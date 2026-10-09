import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { CMS_MODULE } from "../../../modules/cms"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const cmsModuleService = req.scope.resolve(CMS_MODULE) as any

  const sections = await cmsModuleService.listHomeSections(
    { is_active: true },
    { order: { rank: "ASC", created_at: "ASC" } }
  )

  res.json({ sections })
}
