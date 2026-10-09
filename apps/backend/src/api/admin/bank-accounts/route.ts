import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { CMS_MODULE } from "../../../modules/cms"
import { z } from "zod"

const schema = z.object({
  alias: z.string().min(2),
  cbu: z.string().min(10),
  titular: z.string().min(2),
  banco: z.string().optional().nullable(),
  cuit: z.string().optional().nullable(),
  whatsapp: z.string().optional().nullable(),
  is_active: z.boolean().optional(),
})

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const cms = req.scope.resolve(CMS_MODULE) as any
  const accounts = await cms.listBankAccounts({}, { order: { created_at: "ASC" } })
  res.json({ bank_accounts: accounts })
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const cms = req.scope.resolve(CMS_MODULE) as any
  const data = schema.parse(req.body)
  const account = await cms.createBankAccounts(data as any)
  res.status(201).json({ bank_account: account })
}
