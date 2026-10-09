import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { resolveSender } from "./resolve-sender"

/**
 * Envía un email vía el módulo de notificaciones.
 * Nunca lanza: devuelve {ok:false} y loguea, para no romper pedidos ni flujos.
 */
export async function sendEmail(
  container: any,
  input: { to: string; template: string; data?: Record<string, any> }
): Promise<{ ok: boolean; id?: string; error?: string }> {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  try {
    if (!input.to) return { ok: false, error: "sin destinatario" }
    const notificationModule = container.resolve(Modules.NOTIFICATION)
    const { from, replyTo } = await resolveSender(container)
    const result = await notificationModule.createNotifications({
      to: input.to,
      from,
      channel: "email",
      template: input.template,
      data: { ...(input.data || {}), ...(replyTo ? { reply_to: replyTo } : {}) },
    })
    const id = (result as any)?.id || (Array.isArray(result) ? (result as any)[0]?.id : undefined)
    logger.info(`[email] ${input.template} → ${input.to} (${id || "queued"})`)
    return { ok: true, id }
  } catch (e: any) {
    const message = String(e?.message || e).slice(0, 300)
    logger.warn(`[email] fallo ${input.template} → ${input.to}: ${message}`)
    return { ok: false, error: message }
  }
}
