import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { CMS_MODULE } from "../../../modules/cms"

/** Marca pública de la tienda (nombre + logo). Solo lectura. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const cms = req.scope.resolve(CMS_MODULE) as any
  const rows = await cms.listBrandSettings({ id: "default" }).catch(() => [])
  const row = (rows as any[])?.[0]
  res.json({
    store_name: row?.store_name || "FFRANCHESCA",
    logo_url: row?.logo_url || null,
    logo_size: row?.logo_size || "medium",
  })
}
