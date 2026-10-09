import { AbstractPaymentProvider, MedusaError } from "@medusajs/framework/utils"
import type {
  AuthorizePaymentInput,
  AuthorizePaymentOutput,
  CancelPaymentInput,
  CancelPaymentOutput,
  CapturePaymentInput,
  CapturePaymentOutput,
  DeletePaymentInput,
  DeletePaymentOutput,
  GetPaymentStatusInput,
  GetPaymentStatusOutput,
  InitiatePaymentInput,
  InitiatePaymentOutput,
  RefundPaymentInput,
  RefundPaymentOutput,
  RetrievePaymentInput,
  RetrievePaymentOutput,
  UpdatePaymentInput,
  UpdatePaymentOutput,
  ProviderWebhookPayload,
  WebhookActionResult,
} from "@medusajs/framework/types"

type Options = {
  accessToken: string
  returnBaseUrl?: string
}

export type MpCartSnapshot = {
  cart_id: string
  email: string
  currency_code: string
  total: number
  items: { title: string; quantity: number; unit_price: number }[]
}

const MP_API = "https://api.mercadopago.com"

/**
 * Mercado Pago Checkout Pro vía Orders API v1.
 *
 * Nota de diseño: los providers de pago solo ven el cradle del módulo
 * payment (sin acceso a cart/order), por eso el storefront envía una foto
 * del cart en `data` al iniciar la sesión (ver payment/index.tsx).
 *
 * Flujo: initiate crea la orden MP y devuelve checkout_url → el storefront
 * redirige al comprador → MP vuelve a success/failure/pending → el pedido
 * de Medusa se crea al volver (authorize) y se captura vía webhook propio
 * (POST /store/mp-webhook, con req.scope completo).
 */
class MercadoPagoCheckoutProService extends AbstractPaymentProvider {
  static identifier = "mercadopago_pro"

  protected options_: Options

  constructor(container: unknown, options?: Options) {
    super(container as any, options as any)
    this.options_ = {
      accessToken: options?.accessToken || process.env.MERCADOPAGO_ACCESS_TOKEN || "",
      returnBaseUrl:
        options?.returnBaseUrl ||
        process.env.MP_RETURN_BASE_URL ||
        "http://localhost:8000",
    }
  }

  private assertConfigured() {
    if (!this.options_.accessToken) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Mercado Pago sin Access Token (MERCADOPAGO_ACCESS_TOKEN). Cargalo en el .env del backend."
      )
    }
  }

  async mpFetch(path: string, init?: RequestInit, idempotencyKey?: string) {
    this.assertConfigured()
    const res = await fetch(`${MP_API}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.options_.accessToken}`,
        ...(idempotencyKey ? { "X-Idempotency-Key": idempotencyKey } : {}),
        ...(init?.headers || {}),
      },
    })
    const body = await res.json().catch(() => ({}))
    if (!res.ok) {
      throw new MedusaError(
        MedusaError.Types.UNEXPECTED_STATE,
        `Mercado Pago ${path} → ${res.status}: ${JSON.stringify(body).slice(0, 500)}`
      )
    }
    return body
  }

  private toAmount(totalMinor: number): string {
    return (Math.round(totalMinor) / 100).toFixed(2)
  }

  private snapshot(inputData: unknown): MpCartSnapshot {
    const data = (inputData || {}) as Record<string, unknown>
    const snap = (data.snapshot || data) as Partial<MpCartSnapshot>
    const cartId = (snap.cart_id || data.cart_id) as string | undefined
    const email = snap.email as string | undefined
    if (!cartId || !email) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Checkout Pro requiere snapshot del cart (cart_id, email, items, total) en los datos de la sesión."
      )
    }
    return {
      cart_id: cartId,
      email,
      currency_code: (snap.currency_code as string) || "ars",
      total: Number(snap.total ?? 0),
      items: (Array.isArray(snap.items) ? snap.items : []) as MpCartSnapshot["items"],
    }
  }

  async initiatePayment(input: InitiatePaymentInput): Promise<InitiatePaymentOutput> {
    const snap = this.snapshot(input.data)
    const items = snap.items.map((it) => ({
      title: (it.title || "Producto").slice(0, 256),
      quantity: it.quantity || 1,
      unit_price: this.toAmount(it.unit_price ?? 0),
    }))
    const total = this.toAmount(snap.total)
    const base = this.options_.returnBaseUrl!.replace(/\/$/, "")

    const order = await this.mpFetch(
      "/v1/orders",
      {
        method: "POST",
        body: JSON.stringify({
          type: "online",
          processing_mode: "manual",
          total_amount: total,
          external_reference: snap.cart_id.slice(0, 64),
          payer: { email: snap.email },
          items:
            items.length > 0
              ? items
              : [{ title: "Pedido", quantity: 1, unit_price: total }],
          config: {
            online: {
              success_url: `${base}/ar/mp/success?cart_id=${snap.cart_id}`,
              failure_url: `${base}/ar/mp/failure?cart_id=${snap.cart_id}`,
              pending_url: `${base}/ar/mp/pending?cart_id=${snap.cart_id}`,
              auto_return: "approved",
              allowed_user_type: "account_only",
            },
          },
        }),
      },
      `medusa-${snap.cart_id}`
    )

    if (!order?.checkout_url) {
      throw new MedusaError(
        MedusaError.Types.UNEXPECTED_STATE,
        "Mercado Pago no devolvió checkout_url."
      )
    }
    return {
      id: order.id,
      data: {
        mp_order_id: order.id,
        checkout_url: order.checkout_url,
        external_reference: snap.cart_id,
        status: order.status || "created",
      },
    }
  }

  async authorizePayment(input: AuthorizePaymentInput): Promise<AuthorizePaymentOutput> {
    const mpOrderId = (input.data as any)?.mp_order_id as string | undefined
    if (!mpOrderId) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "Sesión sin mp_order_id.")
    }
    const order = await this.mpFetch(`/v1/orders/${mpOrderId}`, { method: "GET" })
    const accredited =
      order?.status === "processed" ||
      order?.status_detail === "accredited" ||
      Number.parseFloat(order?.total_paid_amount || "0") > 0
    if (!accredited) {
      throw new MedusaError(
        MedusaError.Types.PAYMENT_AUTHORIZATION_ERROR,
        `Orden MP ${mpOrderId} no acreditada (status: ${order?.status}).`
      )
    }
    return {
      status: "authorized",
      data: { ...(input.data as object), status: order.status },
    }
  }

  async capturePayment(input: CapturePaymentInput): Promise<CapturePaymentOutput> {
    // Con captura automática/async de MP, el webhook confirma la captura.
    // Acá verificamos el estado vigente de la orden.
    const mpOrderId = (input.data as any)?.mp_order_id as string | undefined
    let status = (input.data as any)?.status
    if (mpOrderId) {
      try {
        const order = await this.mpFetch(`/v1/orders/${mpOrderId}`, { method: "GET" })
        status = order?.status || status
      } catch {}
    }
    return { data: { ...(input.data as object), status: status || "processed" } }
  }

  async cancelPayment(input: CancelPaymentInput): Promise<CancelPaymentOutput> {
    // Sin endpoint de cancel dedicado para este flujo: se cancela lado Medusa.
    // La orden MP expira sola (1h sandbox / 24h prod).
    return { data: { ...(input.data as object), status: "canceled" } }
  }

  async refundPayment(input: RefundPaymentInput): Promise<RefundPaymentOutput> {
    const paymentId =
      ((input.data as any)?.mp_payment_id as string | undefined) ||
      ((input.data as any)?.mp_order_id as string | undefined)
    if (!paymentId) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "Sin referencia de pago MP para reembolsar.")
    }
    const amount = (input as any).amount
    await this.mpFetch(`/v1/payments/${paymentId}/refunds`, {
      method: "POST",
      body: JSON.stringify(amount ? { amount: this.toAmount(amount) } : {}),
    })
    return { data: { ...(input.data as object), status: "refunded" } }
  }

  async deletePayment(_input: DeletePaymentInput): Promise<DeletePaymentOutput> {
    return {}
  }

  async retrievePayment(input: RetrievePaymentInput): Promise<RetrievePaymentOutput> {
    return { data: input.data as Record<string, unknown> }
  }

  async updatePayment(input: UpdatePaymentInput): Promise<UpdatePaymentOutput> {
    return { data: { ...(input.data as object) } }
  }

  async getPaymentStatus(input: GetPaymentStatusInput): Promise<GetPaymentStatusOutput> {
    const status = (((input?.data as any)?.status as string) || "pending") as any
    return { status }
  }

  /**
   * La ruta nativa /hooks/payment/:id no se usa: MP apunta a
   * POST /store/mp-webhook, que sí tiene req.scope completo para correlacionar
   * la notificación con la sesión (por data.mp_order_id) y capturarla.
   */
  async getWebhookActionAndData(
    _payload: ProviderWebhookPayload["payload"]
  ): Promise<WebhookActionResult> {
    return {
      action: "not_supported",
      data: { session_id: "", amount: 0 as any },
    }
  }
}

export default MercadoPagoCheckoutProService
export const services = [MercadoPagoCheckoutProService]
