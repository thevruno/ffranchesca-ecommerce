import { ExecArgs } from "@medusajs/framework/types"
import {
  createShippingOptionsWorkflow,
  deleteShippingOptionsWorkflow,
} from "@medusajs/medusa/core-flows"
import { Modules } from "@medusajs/framework/utils"

const CORREO_PROVIDER = "correo-argentino_correo-argentino"

/**
 * Migra "Envio a domicilio/sucursal" (flat manual) a opciones calculated
 * con el provider de Correo Argentino + dedupea Delivery-cliente.
 * Idempotente.
 */
export default async function seedCorreoShipping({ container }: ExecArgs) {
  const logger = container.resolve("logger")
  const query = container.resolve("query")
  const fulfillmentModule = container.resolve(Modules.FULFILLMENT)

  const { data: profiles } = await query.graph({
    entity: "shipping_profile",
    fields: ["id", "name"],
  })
  const defaultProfile = (profiles as any[]).find(
    (p: any) => p.name === "Envíos Ffranchesca"
  ) || (profiles as any[]).find(
    (p: any) => p.name === "Default Shipping Profile"
  ) || (profiles as any[])[0]
  if (!defaultProfile) throw new Error("No shipping profile")

  const { data: sets } = await query.graph({
    entity: "fulfillment_set",
    fields: ["id", "name", "service_zones.*"],
  })
  let fulfillmentSet = (sets as any[]).find((s: any) => s.name === "Envios Argentina")
  if (!fulfillmentSet) {
    fulfillmentSet = (await fulfillmentModule.createFulfillmentSets({
      name: "Envios Argentina",
      type: "shipping",
      service_zones: [
        { name: "Argentina", geo_zones: [{ country_code: "ar", type: "country" }] },
      ],
    })) as any
  }
  const serviceZoneId =
    fulfillmentSet.service_zones?.[0]?.id ||
    (((await query.graph({ entity: "service_zone", fields: ["id"] })).data as any[])[0] as any).id

  const { data: existing } = await query.graph({
    entity: "shipping_option",
    fields: ["id", "name", "provider_id", "price_type", "created_at"],
  })
  const options = existing as any[]

  // 1) Eliminar flat manuales viejos de Correo (serán reemplazados por calculated)
  const legacyFlat = options.filter(
    (o) =>
      (o.name === "Envio a domicilio" || o.name === "Envio a sucursal") &&
      o.provider_id === "manual_manual"
  )
  if (legacyFlat.length) {
    await deleteShippingOptionsWorkflow(container).run({
      input: { ids: legacyFlat.map((o) => o.id) },
    })
    logger.info(`Deleted legacy flat options: ${legacyFlat.map((o) => o.name).join(", ")}`)
  }

  // 2) Dedup Delivery-cliente (quedarse con el más viejo)
  const cliente = options
    .filter((o) => o.name.includes("Delivery contratado") || o.name.includes("Delivery por cuenta"))
    .sort((a, b) => +new Date(a.created_at) - +new Date(b.created_at))
  if (cliente.length > 1) {
    const dupes = cliente.slice(1)
    await deleteShippingOptionsWorkflow(container).run({
      input: { ids: dupes.map((o) => o.id) },
    })
    logger.info(`Deleted duplicate customer-delivery options: ${dupes.length}`)
  }

  // 2.5) Linkear provider de Correo a los stock locations (requerido por Medusa
  // para crear shipping options con ese provider)
  const link = container.resolve("link")
  const { data: stockLocations } = await query.graph({
    entity: "stock_location",
    fields: ["id", "name"],
  })
  for (const sl of stockLocations as any[]) {
    try {
      await link.create({
        [Modules.STOCK_LOCATION]: { stock_location_id: sl.id },
        [Modules.FULFILLMENT]: { fulfillment_provider_id: CORREO_PROVIDER },
      })
      logger.info(`Linked ${CORREO_PROVIDER} to stock location ${sl.name}`)
    } catch (e: any) {
      // link ya existe → idempotente
      logger.info(`Link ${CORREO_PROVIDER}/${sl.name} already exists (skipped)`)
    }
  }

  // 3) Crear calculated de Correo si faltan
  const { data: current } = await query.graph({
    entity: "shipping_option",
    fields: ["id", "name", "provider_id"],
  }) 
  const names = (current as any[]).map((o) => o.name)
  const toCreate: any[] = []
  if (!names.some((n: string) => n.includes("domicilio") && n.includes("Correo"))) {
    toCreate.push({
      name: "Envío a domicilio — Correo Argentino (precio calculado)",
      price_type: "calculated",
      provider_id: CORREO_PROVIDER,
      service_zone_id: serviceZoneId,
      shipping_profile_id: defaultProfile.id,
      data: { id: "correo-argentino-domicilio" },
      type: {
        label: "Domicilio Correo",
        description: "Envío a domicilio por Correo Argentino con tarifa calculada en tiempo real.",
        code: "domicilio",
      },
      rules: [
        { attribute: "enabled_in_store", value: "true", operator: "eq" },
        { attribute: "is_return", value: "false", operator: "eq" },
      ],
    })
  }
  if (!names.some((n: string) => n.includes("sucursal") && n.includes("Correo"))) {
    toCreate.push({
      name: "Envío a sucursal — Correo Argentino (elegí la sucursal)",
      price_type: "calculated",
      provider_id: CORREO_PROVIDER,
      service_zone_id: serviceZoneId,
      shipping_profile_id: defaultProfile.id,
      data: { id: "correo-argentino-sucursal" },
      type: {
        label: "Sucursal Correo",
        description: "Retiro en sucursal de Correo Argentino. Elegí la sucursal en el checkout.",
        code: "sucursal",
      },
      rules: [
        { attribute: "enabled_in_store", value: "true", operator: "eq" },
        { attribute: "is_return", value: "false", operator: "eq" },
      ],
    })
  }
  if (toCreate.length) {
    await createShippingOptionsWorkflow(container).run({ input: toCreate })
    logger.info(`Created calculated options: ${toCreate.map((o) => o.name).join(" | ")}`)
  } else {
    logger.info("Calculated Correo options already exist")
  }
  logger.info("Correo shipping seeding done")
}
