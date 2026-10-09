import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { CMS_MODULE } from "../../../../modules/cms"
import { z } from "zod"

const updateSchema = z.object({
  handle: z.string().optional().nullable(),
  type: z.enum(["hero", "product_carousel"]).optional(),
  title: z.string().optional().nullable(),
  subtitle: z.string().optional().nullable(),
  image_url: z.string().optional().nullable(),
  images: z.array(z.string()).optional().nullable(),
  cta_text: z.string().optional().nullable(),
  cta_link: z.string().optional().nullable(),
  configuration: z.record(z.string(), z.unknown()).optional().nullable(),
  is_active: z.boolean().optional(),
  rank: z.number().int().optional(),
})

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const cmsModuleService = req.scope.resolve(CMS_MODULE) as any
  const { id } = req.params

  const section = await cmsModuleService.retrieveHomeSection(id)

  res.json({ section })
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const cmsModuleService = req.scope.resolve(CMS_MODULE) as any
  const { id } = req.params
  const body = updateSchema.parse(req.body)

  const section = await cmsModuleService.updateHomeSections({
    id,
    ...body,
  } as any)

  res.json({ section })
}

export async function DELETE(req: MedusaRequest, res: MedusaResponse) {
  const cmsModuleService = req.scope.resolve(CMS_MODULE) as any
  const { id } = req.params

  await cmsModuleService.deleteHomeSections(id)

  res.json({ id, deleted: true })
}
