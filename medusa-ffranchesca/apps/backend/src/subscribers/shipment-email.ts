import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { sendEmail } from "../modules/email/send-email"

/** order.fulfillment_created → aviso de envío en camino. */
export default async function shipmentEmailHandler({
  event: { data },
  container,
}: SubscriberArgs<{ id: string; order_id?: string }>) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const d = data as any
  if (!d?.id && !d?.order_id) return

  try {
    let order: any = null
    let fulfillment: any = null
    if (d.order_id) {
      const r = await query.graph({
        entity: "order",
        fields: ["id", "display_id", "email", "metadata", "shipping_methods.*"],
        filters: { id: d.order_id },
      })
      order = (r.data as any[])?.[0]
    }
    if (d.id) {
      try {
        const r = await query.graph({
          entity: "fulfillment",
          fields: ["id", "data", "order_id"],
          filters: { id: d.id },
        })
        fulfillment = (r.data as any[])?.[0]
        if (fulfillment?.order_id && !order) {
          const r2 = await query.graph({
            entity: "order",
            fields: ["id", "display_id", "email", "metadata", "shipping_methods.*"],
            filters: { id: fulfillment.order_id },
          })
          order = (r2.data as any[])?.[0]
        }
      } catch {}
    }
    if (!order?.email) return

    const meta = order.metadata || {}
    await sendEmail(container, {
      to: order.email,
      template: "shipment-created",
      data: {
        order_id: order.id,
        display_id: order.display_id,
        shipping_name: order.shipping_methods?.[0]?.name || "",
        agency:
          meta.correo_agency_name ||
          (meta.correo_agency_code ? `Sucursal ${meta.correo_agency_code}` : ""),
        tracking: (fulfillment?.data as any)?.tracking_number || "",
      },
    })
  } catch (e: any) {
    logger.warn(`[email] aviso de envío falló: ${String(e?.message || e).slice(0, 200)}`)
  }
}

export const config: SubscriberConfig = {
  event: "order.fulfillment_created",
}
