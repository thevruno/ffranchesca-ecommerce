import { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { updateSalesChannelsWorkflow } from "@medusajs/medusa/core-flows"

/**
 * Nombres representativos (idempotente, seguro de re-ejecutar):
 * - Canal: "Default Sales Channel" → "Tienda Online"
 * - Perfil:  "Default Shipping Profile" → "Envíos Ffranchesca"
 * Todo el código referencia por id: el renombre es solo cosmético.
 */
export default async function renameStoreBasics({ container }: ExecArgs) {
  const logger = container.resolve("logger")
  const query = container.resolve("query")

  const { data: channels } = await query.graph({
    entity: "sales_channel",
    fields: ["id", "name"],
  })
  const channel = (channels as any[]).find(
    (c) => c.name === "Tienda Online" || c.name === "Default Sales Channel"
  )
  if (channel && channel.name !== "Tienda Online") {
    await updateSalesChannelsWorkflow(container).run({
      input: {
        selector: { id: channel.id },
        update: { name: "Tienda Online" },
      },
    })
    logger.info(`Canal renombrado → Tienda Online (${channel.id})`)
  } else {
    logger.info("Canal ya se llama Tienda Online (o no existe)")
  }

  const fulfillment = container.resolve(Modules.FULFILLMENT) as any
  const { data: profiles } = await query.graph({
    entity: "shipping_profile",
    fields: ["id", "name"],
  })
  const profile = (profiles as any[]).find(
    (p) => p.name === "Envíos Ffranchesca" || p.name === "Default Shipping Profile"
  )
  if (profile && profile.name !== "Envíos Ffranchesca") {
    await fulfillment.updateShippingProfiles({
      id: profile.id,
      name: "Envíos Ffranchesca",
    })
    logger.info(`Perfil renombrado → Envíos Ffranchesca (${profile.id})`)
  } else {
    logger.info("Perfil ya se llama Envíos Ffranchesca (o no existe)")
  }
}
