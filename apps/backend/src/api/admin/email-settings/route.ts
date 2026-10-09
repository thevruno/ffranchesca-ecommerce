import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { z } from "@medusajs/framework/zod"
import { CMS_MODULE } from "../../../modules/cms"

const schema = z.object({
  from_name: z.string().min(2).max(80),
  from_email: z.string().email().max(160),
  reply_to: z.string().email().max(160).optional().nullable().or(z.literal("")),
})

/** Remitente de emails (singleton id "default"), editable desde el admin. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const cms = req.scope.resolve(CMS_MODULE) as any
  const rows = await cms.listEmailSettings({ id: "default" }).catch(() => [])
  const row = (rows as any[])?.[0] || {
    id: "default",
    from_name: process.env.EMAIL_FROM_NAME || "Ffranchesca",
    from_email: process.env.EMAIL_FROM_DEFAULT || "ventas@ffranchesca.com",
    reply_to: null,
  }
  res.json({ email_settings: row })
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const data = schema.parse(req.body)
  const cms = req.scope.resolve(CMS_MODULE) as any
  const payload = {
    from_name: data.from_name,
    from_email: data.from_email,
    reply_to: data.reply_to || null,
  }
  const rows = await cms.listEmailSettings({ id: "default" }).catch(() => [])
  const row =
    (rows as any[])?.length > 0
      ? await cms.updateEmailSettings({ id: "default", ...payload })
      : await cms.createEmailSettings({ id: "default", ...payload })
  res.json({ email_settings: row })
}
