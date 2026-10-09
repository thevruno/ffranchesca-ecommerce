import { ExecArgs } from "@medusajs/framework/types"
import { CMS_MODULE } from "../modules/cms"

/**
 * Asegura la fila singleton de remitente (id "default").
 * Idempotente. Los valores iniciales salen del env con fallback.
 */
export default async function seedEmailSettings({ container }: ExecArgs) {
  const logger = container.resolve("logger")
  const cms = container.resolve(CMS_MODULE) as any

  const existing = await cms.listEmailSettings({ id: "default" }).catch(() => [])
  if ((existing as any[])?.length) {
    logger.info("Email settings already seeded")
    return
  }
  await cms.createEmailSettings({
    id: "default",
    from_name: process.env.EMAIL_FROM_NAME || "Ffranchesca",
    from_email: process.env.EMAIL_FROM_DEFAULT || "ventas@ffranchesca.com",
  })
  logger.info("Email settings seeded (default sender)")
}
