import { ExecArgs } from "@medusajs/framework/types"
import {
  createShippingOptionsWorkflow,
  createShippingProfilesWorkflow,
} from "@medusajs/medusa/core-flows"
import { Modules, ContainerRegistrationKeys } from "@medusajs/framework/utils"

export default async function seedDelivery({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const link = container.resolve(ContainerRegistrationKeys.LINK)
  const fulfillmentModule = container.resolve(Modules.FULFILLMENT)

  logger.info("Seeding delivery options...")

  // Find existing profile and fulfillment set
  const { data: profiles } = await query.graph({
    entity: "shipping_profile",
    fields: ["id", "name"],
  })
  const defaultProfile = profiles.find((p: any) => p.name === "Envíos Ffranchesca")
    || profiles.find((p: any) => p.name === "Default Shipping Profile")
    || profiles[0]
  if (!defaultProfile) throw new Error("No shipping profile")

  const { data: sets } = await query.graph({
    entity: "fulfillment_set",
    fields: ["id", "name", "service_zones.*"],
  })
  let fulfillmentSet = sets.find((s: any) => s.name === "Envios Argentina") as any
  if (!fulfillmentSet) {
    fulfillmentSet = (await fulfillmentModule.createFulfillmentSets({
      name: "Envios Argentina",
      type: "shipping",
      service_zones: [{ name: "Argentina", geo_zones: [{ country_code: "ar", type: "country" }] }],
    })) as any
  }
  const serviceZoneId =
    fulfillmentSet.service_zones?.[0]?.id ||
    ((await query.graph({ entity: "service_zone", fields: ["id"] })).data[0] as any).id

  // Ensure pickup fulfillment set exists
  // Both options under shipping set as flat 0, distinct names for frontend filtering

  const { data: existingOptions } = await query.graph({
    entity: "shipping_option",
    fields: ["id", "name"],
  })
  const hasRetiro = existingOptions.some((o: any) => o.name.includes("Retiro"))
  const hasCliente = existingOptions.some(
    (o: any) => o.name.includes("Delivery contratado") || o.name.includes("Delivery por cuenta")
  )

  if (!hasRetiro) {
    await createShippingOptionsWorkflow(container).run({
      input: [
        {
          name: "Retiro en taller - Manuel Carles 3059, Poeta Lugones (X5008) - Sin costo",
          price_type: "flat",
          provider_id: "manual_manual",
          service_zone_id: serviceZoneId,
          shipping_profile_id: defaultProfile.id,
          type: { label: "Retiro en taller", description: "Retirá tu pedido en nuestro taller en Manuel Carles 3059, Bº Poeta Lugones, X5008 Córdoba. Coordinamos por WhatsApp. Sin costo.", code: "pickup" },
          prices: [{ currency_code: "ars", amount: 0 }],
          rules: [
            { attribute: "enabled_in_store", value: "true", operator: "eq" },
            { attribute: "is_return", value: "false", operator: "eq" },
          ],
        },
      ],
    })
    logger.info("Created Retiro option")
  }

  if (!hasCliente) {
    await createShippingOptionsWorkflow(container).run({
      input: [
        {
          name: "Delivery contratado por cliente (PedidosYa/Uber/Cabify) - Sin costo",
          price_type: "flat",
          provider_id: "manual_manual",
          service_zone_id: serviceZoneId,
          shipping_profile_id: defaultProfile.id,
          type: { label: "Delivery cliente", description: "El cliente coordina su propio delivery (PedidosYa, Uber, Cabify u otro). Sin costo de flete, solo coordinamos entrega por WhatsApp.", code: "customer_delivery" },
          prices: [{ currency_code: "ars", amount: 0 }],
          rules: [
            { attribute: "enabled_in_store", value: "true", operator: "eq" },
            { attribute: "is_return", value: "false", operator: "eq" },
          ],
        },
      ],
    })
    logger.info("Created customer delivery option")
  }

  logger.info("Delivery seeding done")
}
