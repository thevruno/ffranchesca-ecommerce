import { ExecArgs } from "@medusajs/framework/types"
import { CMS_MODULE } from "../modules/cms"

/**
 * Asegura la fila singleton de datos de la tienda (id "default").
 * Idempotente.
 */
export default async function seedStoreInfo({ container }: ExecArgs) {
  const logger = container.resolve("logger")
  const cms = container.resolve(CMS_MODULE) as any

  const existing = await cms.listStoreInfos({ id: "default" }).catch(() => [])
  if ((existing as any[])?.length) {
    logger.info("Store info already seeded")
    return
  }
  await cms.createStoreInfos({
    id: "default",
    pickup_address: "Manuel Carles 3059, Bº Poeta Lugones, X5008 Córdoba",
  })
  logger.info("Store info seeded")
}
