import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { CMS_MODULE } from "../../../modules/cms"

/** Contenidos activos del storefront por slot (público, solo lectura). */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const cms = req.scope.resolve(CMS_MODULE) as any
  const slot = req.query.slot as string | undefined
  const filters: Record<string, unknown> = { is_active: true }
  if (slot) {
    filters.slot = slot
  }
  const rows = await cms
    .listSiteMessages(filters, { order: { rank: "ASC" } })
    .catch(() => [])
  res.json({ site_messages: rows })
}
