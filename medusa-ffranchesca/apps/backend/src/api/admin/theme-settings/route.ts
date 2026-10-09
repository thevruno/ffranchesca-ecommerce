import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { z } from "@medusajs/framework/zod"
import { CMS_MODULE } from "../../../modules/cms"

export const THEME_PALETTES = [
  "actual",
  "mauve",
  "lavender",
  "plum",
  "rose",
] as const

const schema = z.object({
  palette: z.enum(THEME_PALETTES),
})

/** Paleta activa del storefront (singleton id "default"), editable desde el admin. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const cms = req.scope.resolve(CMS_MODULE) as any
  const rows = await cms.listThemeSettings({ id: "default" }).catch(() => [])
  const row = (rows as any[])?.[0] || { id: "default", palette: "actual" }
  res.json({ theme_settings: row })
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const data = schema.parse(req.body)
  const cms = req.scope.resolve(CMS_MODULE) as any
  const rows = await cms.listThemeSettings({ id: "default" }).catch(() => [])
  const row =
    (rows as any[])?.length > 0
      ? await cms.updateThemeSettings({ id: "default", palette: data.palette })
      : await cms.createThemeSettings({ id: "default", palette: data.palette })
  res.json({ theme_settings: row })
}
