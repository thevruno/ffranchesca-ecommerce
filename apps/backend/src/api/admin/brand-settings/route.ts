import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { z } from "@medusajs/framework/zod"
import { CMS_MODULE } from "../../../modules/cms"

const schema = z.object({
  store_name: z.string().min(2).max(60),
  logo_url: z.string().url().max(500).optional().nullable().or(z.literal("")),
  logo_size: z.enum(["small", "medium", "large"]).optional().nullable(),
})

const FALLBACK = {
  id: "default",
  store_name: "FFRANCHESCA",
  logo_url: null,
  logo_size: "medium",
}

/** Marca de la tienda (singleton id "default"), editable desde el admin. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const cms = req.scope.resolve(CMS_MODULE) as any
  const rows = await cms.listBrandSettings({ id: "default" }).catch(() => [])
  const row = (rows as any[])?.[0] || FALLBACK
  res.json({
    brand_settings: { ...row, logo_size: row.logo_size || "medium" },
  })
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const data = schema.parse(req.body)
  const cms = req.scope.resolve(CMS_MODULE) as any
  const payload = {
    store_name: data.store_name,
    logo_url: data.logo_url || null,
    logo_size: data.logo_size || "medium",
  }
  const rows = await cms.listBrandSettings({ id: "default" }).catch(() => [])
  const row =
    (rows as any[])?.length > 0
      ? await cms.updateBrandSettings({ id: "default", ...payload })
      : await cms.createBrandSettings({ id: "default", ...payload })
  res.json({ brand_settings: row })
}
