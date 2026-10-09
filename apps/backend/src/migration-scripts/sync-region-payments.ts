import { ExecArgs } from "@medusajs/framework/types"
import { updateRegionsWorkflow } from "@medusajs/medusa/core-flows"

// Métodos ofrecidos en el checkout:
// 1. Transferencia bancaria, 2. Mercado Pago Checkout Pro, 3. Efectivo en taller.
// pp_system_default y pp_pending_payment_* quedan registrados pero NO se ofrecen.
const WANTED = [
  "pp_bank_transfer_bank-transfer",
  "pp_mercadopago_pro_checkout-pro",
  "pp_manual_pickup_manual-pickup",
]

const RETIRED = ["pp_system_default", "pp_pending_payment_pending-payment"]

/**
 * Sincroniza los payment providers de la región Argentina existente.
 * Agrega los de WANTED (solo si el provider está registrado en el backend)
 * y quita los de RETIRED. Idempotente.
 */
export default async function syncRegionPayments({ container }: ExecArgs) {
  const logger = container.resolve("logger")
  const query = container.resolve("query")

  const { data: regions } = await query.graph({
    entity: "region",
    fields: ["id", "name", "payment_providers.*"],
    filters: { name: "Argentina" },
  })
  const region = (regions as any[])[0]
  if (!region) throw new Error("Region 'Argentina' not found")

  const current: string[] = (region.payment_providers || []).map((p: any) => p.id)

  // Providers registrados en este backend (los no registrados fallarían en el update)
  const { data: providers } = await query.graph({
    entity: "payment_provider",
    fields: ["id"],
  })
  const registered = new Set((providers as any[]).map((p: any) => p.id))

  const merged = [
    ...current.filter((id) => !RETIRED.includes(id)),
  ]
  for (const id of WANTED) {
    if (!merged.includes(id) && registered.has(id)) merged.push(id)
  }
  for (const id of WANTED) {
    if (!merged.includes(id) && !registered.has(id)) {
      logger.info(`Skipping ${id}: provider not registered (missing env/restart?)`)
    }
  }

  const same =
    merged.length === current.length && merged.every((id) => current.includes(id))
  if (same) {
    logger.info(`Region Argentina already in sync: ${current.join(", ")}`)
    return
  }

  await updateRegionsWorkflow(container).run({
    input: {
      selector: { id: region.id },
      update: { payment_providers: merged },
    },
  })
  logger.info(`Region Argentina payment providers: ${current.join(", ")} -> ${merged.join(", ")}`)
}
