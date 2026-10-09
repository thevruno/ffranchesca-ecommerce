import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import {
  ContainerRegistrationKeys,
  Modules,
} from "@medusajs/framework/utils"

/**
 * Propaga metadata del cart al order en order.placed.
 * Claves: payment_subtype, customer_delivery_provider, customer_delivery_note,
 * payment_proof_url, payment_proof_provider, payment_proof_at,
 * correo_agency_code, correo_agency_name, correo_province.
 * Medusa suele copiar metadata automáticamente, pero este subscriber
 * garantiza que no se pierda nada si el cart ya fue convertido.
 */
export default async function orderMetadataHandler({
  event: { data },
  container,
}: SubscriberArgs<{ id: string }>) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const orderModule = container.resolve(Modules.ORDER) as any
  const cartModule = container.resolve(Modules.CART) as any

  const orderId = (data as any)?.id
  if (!orderId) return

  try {
    const order = await orderModule.retrieveOrder(orderId, {
      select: ["id", "metadata", "cart_id"],
    } as any)
    const meta = (order?.metadata as Record<string, unknown>) || {}
    const cartId = (order as any)?.cart_id as string | undefined

    const needed = [
      "payment_subtype",
      "customer_delivery_provider",
      "customer_delivery_note",
      "payment_proof_url",
      "payment_proof_provider",
      "payment_proof_at",
      "correo_agency_code",
      "correo_agency_name",
      "correo_province",
    ]
    const missing = needed.filter((k) => meta[k] === undefined || meta[k] === null)
    if (!missing.length || !cartId) return

    try {
      const cart = await cartModule.retrieveCart(cartId, {
        select: ["id", "metadata"],
      } as any)
      const cartMeta = (cart?.metadata as Record<string, unknown>) || {}
      const toCopy: Record<string, unknown> = {}
      for (const k of missing) {
        if (cartMeta[k] !== undefined) toCopy[k] = cartMeta[k]
      }
      if (Object.keys(toCopy).length) {
        await orderModule.updateOrders(orderId, {
          metadata: { ...meta, ...toCopy },
        })
        logger.info(`[order-metadata] Copied ${Object.keys(toCopy).join(",")} to order ${orderId}`)
      }
    } catch (e) {
      logger.warn(`[order-metadata] Could not copy cart metadata for order ${orderId}: ${e}`)
    }
  } catch (e) {
    logger.warn(`[order-metadata] Handler failed for order ${orderId}: ${e}`)
  }
}

export const config: SubscriberConfig = {
  event: "order.placed",
}
