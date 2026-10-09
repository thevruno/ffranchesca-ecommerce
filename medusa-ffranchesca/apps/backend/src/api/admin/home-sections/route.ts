import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { CMS_MODULE } from "../../../modules/cms"
import { z } from "zod"

const createSchema = z.object({
  handle: z.string().optional().nullable(),
  type: z.enum(["hero", "product_carousel"]),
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
  const sections = await cmsModuleService.listHomeSections(
    {},
    { order: { rank: "ASC", created_at: "ASC" } }
  )
  res.json({ sections })
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const cmsModuleService = req.scope.resolve(CMS_MODULE) as any
  const body = createSchema.parse(req.body)

  // For hero uniqueness, if creating hero and active hero already exists, keep both but admin will manage is_active
  const section = await cmsModuleService.createHomeSections(body as any)

  res.status(201).json({ section })
}
