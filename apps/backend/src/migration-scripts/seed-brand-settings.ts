import { ExecArgs } from "@medusajs/framework/types"
import { CMS_MODULE } from "../modules/cms"

/**
 * Asegura la fila singleton de marca (id "default").
 * Idempotente.
 */
export default async function seedBrandSettings({ container }: ExecArgs) {
  const logger = container.resolve("logger")
  const cms = container.resolve(CMS_MODULE) as any

  const existing = await cms.listBrandSettings({ id: "default" }).catch(() => [])
  if ((existing as any[])?.length) {
    logger.info("Brand settings already seeded")
    return
  }
  await cms.createBrandSettings({ id: "default", store_name: "FFRANCHESCA" })
  logger.info("Brand settings seeded (FFRANCHESCA)")
}
