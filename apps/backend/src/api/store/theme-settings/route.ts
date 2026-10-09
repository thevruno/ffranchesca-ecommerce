import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { CMS_MODULE } from "../../../modules/cms"

/** Paleta activa del storefront (público, solo lectura). */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const cms = req.scope.resolve(CMS_MODULE) as any
  const rows = await cms.listThemeSettings({ id: "default" }).catch(() => [])
  const palette = (rows as any[])?.[0]?.palette || "actual"
  res.json({ palette })
}
