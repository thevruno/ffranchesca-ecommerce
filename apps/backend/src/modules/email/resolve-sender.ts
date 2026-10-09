import { CMS_MODULE } from "../cms"

/**
 * Resuelve el remitente: settings del admin (EmailSetting id "default")
 * con fallback a env (EMAIL_FROM_NAME / EMAIL_FROM_DEFAULT).
 * Devuelve formato "Nombre <email>" apto para Resend.
 */
export async function resolveSender(container: any): Promise<{
  from: string
  replyTo?: string
}> {
  const fallbackName = process.env.EMAIL_FROM_NAME || "Ffranchesca"
  const fallbackEmail =
    process.env.EMAIL_FROM_DEFAULT || "ventas@ffranchesca.com"

  try {
    const cms = container.resolve(CMS_MODULE) as any
    const settings = await cms.listEmailSettings({ id: "default" }).catch(() => [])
    const row = (settings as any[])?.[0]
    const name = row?.from_name || fallbackName
    const email = row?.from_email || fallbackEmail
    return {
      from: `${name} <${email}>`,
      replyTo: row?.reply_to || undefined,
    }
  } catch {
    return { from: `${fallbackName} <${fallbackEmail}>` }
  }
}
