import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { sendEmail } from "../modules/email/send-email"

/** invite.created / invite.resent → email con link de aceptación al panel. */
export default async function inviteEmailHandler({
  event: { data },
  container,
}: SubscriberArgs<{ id: string }>) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const inviteId = (data as any)?.id
  if (!inviteId) return

  const { data: invites } = await query.graph({
    entity: "invite",
    fields: ["id", "email", "token"],
    filters: { id: inviteId },
  })
  const invite = (invites as any[])?.[0]
  if (!invite?.email || !invite?.token) return

  const backend = (process.env.BACKEND_URL || "http://localhost:9000").replace(/\/$/, "")
  await sendEmail(container, {
    to: invite.email,
    template: "admin-invite",
    data: {
      invite_url: `${backend}/app/invite?token=${invite.token}`,
      email: invite.email,
    },
  })
}

export const config: SubscriberConfig = {
  event: ["invite.created", "invite.resent"],
}
