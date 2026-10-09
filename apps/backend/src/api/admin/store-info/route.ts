import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { z } from "@medusajs/framework/zod"
import { CMS_MODULE } from "../../../modules/cms"

const schema = z.object({
  pickup_address: z.string().min(5).max(300),
})

/** Datos de la tienda (singleton id "default"), editable desde el admin. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const cms = req.scope.resolve(CMS_MODULE) as any
  const rows = await cms.listStoreInfos({ id: "default" }).catch(() => [])
  const row = (rows as any[])?.[0] || {
    id: "default",
    pickup_address: "Manuel Carles 3059, Bº Poeta Lugones, X5008 Córdoba",
  }
  res.json({ store_info: row })
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const data = schema.parse(req.body)
  const cms = req.scope.resolve(CMS_MODULE) as any
  const rows = await cms.listStoreInfos({ id: "default" }).catch(() => [])
  const row =
    (rows as any[])?.length > 0
      ? await cms.updateStoreInfos({
          id: "default",
          pickup_address: data.pickup_address,
        })
      : await cms.createStoreInfos({
          id: "default",
          pickup_address: data.pickup_address,
        })
  res.json({ store_info: row })
}
