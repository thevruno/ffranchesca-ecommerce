import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { sendEmail } from "../modules/email/send-email"

/**
 * auth.password_reset → email con link de restablecimiento.
 * Clientes van al storefront; admins/users al panel.
 */
export default async function passwordResetHandler({
  event: { data },
  container,
}: SubscriberArgs<{ entity_id: string; token: string; actor_type: string }>) {
  const d = data as any
  const email: string = d?.entity_id
  const token: string = d?.token
  const actorType: string = d?.actor_type
  if (!email || !token) return

  const storefront = (
    process.env.STOREFRONT_URL || "http://localhost:8000"
  ).replace(/\/$/, "")
  const backend =
    (process.env.BACKEND_URL || "http://localhost:9000").replace(/\/$/, "")
  const resetUrl =
    actorType === "customer"
      ? `${storefront}/ar/reset-password?token=${encodeURIComponent(token)}&email=${encodeURIComponent(email)}`
      : `${backend}/app/reset-password?token=${encodeURIComponent(token)}&email=${encodeURIComponent(email)}`

  await sendEmail(container, {
    to: email,
    template: "password-reset",
    data: { reset_url: resetUrl, email, actor_type: actorType },
  })
}

export const config: SubscriberConfig = {
  event: "auth.password_reset",
}
