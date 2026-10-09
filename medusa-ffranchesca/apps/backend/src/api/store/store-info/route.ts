import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { CMS_MODULE } from "../../../modules/cms"

/** Datos públicos de la tienda (punto de retiro). Solo lectura. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const cms = req.scope.resolve(CMS_MODULE) as any
  const rows = await cms.listStoreInfos({ id: "default" }).catch(() => [])
  const pickup_address =
    (rows as any[])?.[0]?.pickup_address ||
    "Manuel Carles 3059, Bº Poeta Lugones, X5008 Córdoba"
  res.json({ pickup_address })
}
