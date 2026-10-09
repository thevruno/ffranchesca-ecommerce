import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import {
  ContainerRegistrationKeys,
  Modules,
} from "@medusajs/framework/utils"

/**
 * product.created → si el producto nace sin canal, lo vincula a
 * "Tienda Online" para que nunca quede invisible por olvido.
 * Nunca rompe la creación (todo dentro de try/catch).
 */
export default async function productDefaultChannel({
  event: { data },
  container,
}: SubscriberArgs<{ id: string }>) {
  try {
    const productId = (data as any)?.id
    if (!productId) return

    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const { data: products } = await query.graph({
      entity: "product",
      fields: ["id", "sales_channels.id"],
      filters: { id: productId },
    })
    const product = (products as any[])?.[0]
    if (!product || (product.sales_channels || []).length > 0) return

    const { data: channels } = await query.graph({
      entity: "sales_channel",
      fields: ["id", "name"],
    })
    const channel = (channels as any[]).find(
      (c) => c.name === "Tienda Online"
    ) || (channels as any[])[0]
    if (!channel) return

    const link = container.resolve(ContainerRegistrationKeys.LINK)
    await link.create({
      [Modules.PRODUCT]: { product_id: productId },
      [Modules.SALES_CHANNEL]: { sales_channel_id: channel.id },
    })

    const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
    logger.info(
      `[product-channel] Producto ${productId} vinculado a canal ${channel.id}`
    )
  } catch (e) {
    // Nunca bloquear la creación del producto
  }
}

export const config: SubscriberConfig = {
  event: "product.created",
}
