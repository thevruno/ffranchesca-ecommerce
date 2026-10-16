import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { sendEmail } from "../modules/email/send-email"

const paymentTitle = (providerId?: string) => {
  if (!providerId) return "—"
  if (providerId.includes("bank_transfer")) return "Transferencia bancaria"
  if (providerId.includes("mercadopago")) return "Mercado Pago"
  if (providerId.includes("manual_pickup")) return "Efectivo en taller"
  if (providerId.includes("pending")) return "Pago pendiente"
  return providerId
}

// Mismo formato que el storefront: "$15.000", sin código de moneda ni decimales.
const money = (minor: number, currency = "ars") =>
  new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: currency.toUpperCase(),
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format((minor || 0) / 100)

/**
 * order.placed → email de confirmación con resumen del pedido.
 * Nunca rompe la creación del pedido (sendEmail no lanza).
 */
export default async function orderConfirmationHandler({
  event: { data },
  container,
}: SubscriberArgs<{ id: string }>) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const orderId = (data as any)?.id
  if (!orderId) return

  try {
    const { data: orders } = await query.graph({
      entity: "order",
      fields: [
        "id",
        "display_id",
        "email",
        "currency_code",
        "total",
        "metadata",
        "shipping_address.*",
        "items.*",
        "shipping_methods.*",
        "payment_collections.payment_sessions.*",
      ],
      filters: { id: orderId },
    })
    const order = (orders as any[])?.[0]
    if (!order?.email) {
      logger.warn(`[email] orden ${orderId} sin email, no se envía confirmación`)
      return
    }
    const shipping = order.shipping_methods?.[0]
    const session = order.payment_collections?.[0]?.payment_sessions?.[0]
    const meta = order.metadata || {}
    const providerId: string = session?.provider_id || ""
    const agency =
      meta.correo_agency_name ||
      (meta.correo_agency_code ? `Sucursal ${meta.correo_agency_code}` : "")

    await sendEmail(container, {
      to: order.email,
      template: "order-confirmation",
      data: {
        order_id: order.id,
        display_id: order.display_id,
        customer_name:
          `${order.shipping_address?.first_name || ""} ${order.shipping_address?.last_name || ""}`.trim(),
        total: money(order.total, order.currency_code),
        items: (order.items || []).map((it: any) => ({
          title: it.title || it.variant_title || "Producto",
          quantity: it.quantity,
          price: money(it.unit_price * it.quantity, order.currency_code),
        })),
        shipping_name: shipping?.name || "",
        agency,
        payment_title: paymentTitle(providerId),
        proof_instructions:
          providerId.includes("bank_transfer") || providerId.includes("pending")
            ? "Si pagaste por transferencia, subí el comprobante desde tu pedido o por WhatsApp."
            : "",
      },
    })
  } catch (e: any) {
    logger.warn(`[email] confirmación orden ${orderId} falló: ${String(e?.message || e).slice(0, 200)}`)
  }
}

export const config: SubscriberConfig = {
  event: "order.placed",
}
