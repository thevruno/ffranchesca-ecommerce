import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"

const MP_API = "https://api.mercadopago.com"
const PROVIDER_ID = "pp_mercadopago_pro_checkout-pro"

async function mpGet(path: string, token: string) {
  const res = await fetch(`${MP_API}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(`MP ${path} → ${res.status}`)
  return body
}

/**
 * POST /store/mp-webhook — Webhook de Mercado Pago (Checkout Pro / Orders API).
 *
 * Configurar esta URL en el panel de la app MP (notificaciones).
 * Seguridad: ante cada aviso se verifica el estado server-to-server contra
 * la API de MP con nuestro token; solo se actúa si la orden está acreditada
 * y su external_reference matchea una sesión nuestra. Siempre responde 200.
 */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const token = process.env.MERCADOPAGO_ACCESS_TOKEN || ""
  if (!token) return res.json({ ok: true, skipped: "no-token" })

  const body = (req.body || {}) as any
  const topic: string = body.topic || body.type || ""
  const resourceId: string =
    body?.data?.id?.toString() || body?.resource?.split("/").pop() || ""
  if (!resourceId) return res.json({ ok: true, skipped: "no-resource" })

  try {
    // 1) Resolver orden MP + estado verificado
    let mpOrderId = ""
    let status = ""
    let externalRef = ""
    if (topic.includes("payment")) {
      const payment = await mpGet(`/v1/payments/${resourceId}`, token)
      status = (payment.status || "").toLowerCase()
      externalRef = payment.external_reference || ""
      mpOrderId = payment.order_id?.toString() || ""
      if (!mpOrderId && externalRef) {
        // Sin order_id: igual intentamos correlacionar por external_reference
      }
    } else {
      mpOrderId = resourceId
      const order = await mpGet(`/v1/orders/${mpOrderId}`, token)
      status = (order.status || "").toLowerCase()
      if (order.status_detail === "accredited") status = "approved"
      if (Number.parseFloat(order.total_paid_amount || "0") > 0) status = "approved"
      externalRef = order.external_reference || ""
    }
    const approved = ["approved", "accredited", "processed"].includes(status)
    if (!approved || !externalRef) {
      return res.json({ ok: true, skipped: "not-approved-or-no-ref", status })
    }

    // 2) Correlacionar con sesión nuestra (query.graph sí ve pagos)
    const query = req.scope.resolve("query") as any
    const { data: sessions } = await query.graph({
      entity: "payment_session",
      fields: ["id", "status", "data", "payment_collection_id"],
      filters: { provider_id: PROVIDER_ID },
      pagination: { take: 50, skip: 0 },
    })
    const session = (sessions as any[]).find(
      (s) =>
        (s.data as any)?.external_reference === externalRef ||
        (s.data as any)?.mp_order_id === mpOrderId
    )
    if (!session) return res.json({ ok: true, skipped: "no-session" })

    // 3) Si el pedido ya existe (pago autorizado), capturarlo
    const { data: payments } = await query.graph({
      entity: "payment",
      fields: ["id", "captured_amount", "authorized_amount"],
      filters: { payment_collection_id: session.payment_collection_id },
    })
    const payment = (payments as any[])?.[0]
    if (!payment) return res.json({ ok: true, skipped: "no-payment-yet" })

    const captured = Number((payment as any).captured_amount?.value ?? (payment as any).captured_amount ?? 0)
    const authorized = Number((payment as any).authorized_amount?.value ?? (payment as any).authorized_amount ?? 0)
    if (captured >= authorized && authorized > 0) {
      return res.json({ ok: true, skipped: "already-captured" })
    }
    const paymentModule = req.scope.resolve(Modules.PAYMENT) as any
    await paymentModule.capturePayment({ payment_id: payment.id })
    return res.json({ ok: true, captured: payment.id })
  } catch (e: any) {
    return res.json({ ok: true, skipped: "error", message: String(e?.message || e).slice(0, 200) })
  }
}

export async function GET(_req: MedusaRequest, res: MedusaResponse) {
  res.json({ message: "POST Mercado Pago notifications here" })
}
