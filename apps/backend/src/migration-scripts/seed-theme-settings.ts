import { ExecArgs } from "@medusajs/framework/types"
import { CMS_MODULE } from "../modules/cms"

/**
 * Asegura la fila singleton de paleta (id "default").
 * Idempotente. Arranca en "actual" (paleta original, sin cambio visual).
 */
export default async function seedThemeSettings({ container }: ExecArgs) {
  const logger = container.resolve("logger")
  const cms = container.resolve(CMS_MODULE) as any

  const existing = await cms.listThemeSettings({ id: "default" }).catch(() => [])
  if ((existing as any[])?.length) {
    logger.info("Theme settings already seeded")
    return
  }
  await cms.createThemeSettings({ id: "default", palette: "actual" })
  logger.info("Theme settings seeded (palette: actual)")
}
