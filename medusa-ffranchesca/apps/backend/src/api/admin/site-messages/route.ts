import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { z } from "@medusajs/framework/zod"
import { CMS_MODULE } from "../../../modules/cms"

export const SITE_MESSAGE_SLOTS = ["product-shipping", "announcement"] as const
export const SITE_MESSAGE_ICONS = [
  "truck",
  "card",
  "refresh",
  "back",
  "shield",
  "chat",
  "tag",
  "check",
  "pin",
] as const

const upsertSchema = z.object({
  id: z.string().optional(),
  slot: z.enum(SITE_MESSAGE_SLOTS),
  title: z.string().min(1).max(120),
  body: z.string().max(500).optional().nullable(),
  icon: z.enum(SITE_MESSAGE_ICONS),
  link: z.string().max(300).optional().nullable(),
  is_active: z.boolean().optional(),
  rank: z.number().int().min(0).optional(),
})

/** Contenidos del storefront (Admin → Contenidos). */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const cms = req.scope.resolve(CMS_MODULE) as any
  const slot = req.query.slot as string | undefined
  const rows = await cms
    .listSiteMessages(
      slot ? { slot } : {},
      { order: { rank: "ASC" } }
    )
    .catch(() => [])
  res.json({ site_messages: rows })
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const data = upsertSchema.parse(req.body)
  const cms = req.scope.resolve(CMS_MODULE) as any

  if (data.id) {
    const { id, ...payload } = data
    const row = await cms.updateSiteMessages({ id, ...payload })
    return res.json({ site_message: row })
  }

  const row = await cms.createSiteMessages({
    slot: data.slot,
    title: data.title,
    body: data.body ?? null,
    icon: data.icon,
    link: data.link || null,
    is_active: data.is_active ?? true,
    rank: data.rank ?? 0,
  })
  res.json({ site_message: row })
}
