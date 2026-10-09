import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { CMS_MODULE } from "../../../../modules/cms"
import { z } from "zod"

const schema = z.object({
  alias: z.string().optional(),
  cbu: z.string().optional(),
  titular: z.string().optional(),
  banco: z.string().optional().nullable(),
  cuit: z.string().optional().nullable(),
  whatsapp: z.string().optional().nullable(),
  is_active: z.boolean().optional(),
})

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const cms = req.scope.resolve(CMS_MODULE) as any
  const account = await cms.retrieveBankAccount(req.params.id)
  res.json({ bank_account: account })
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const cms = req.scope.resolve(CMS_MODULE) as any
  const data = schema.parse(req.body)
  const account = await cms.updateBankAccounts({ id: req.params.id, ...data } as any)
  res.json({ bank_account: account })
}

export async function DELETE(req: MedusaRequest, res: MedusaResponse) {
  const cms = req.scope.resolve(CMS_MODULE) as any
  await cms.deleteBankAccounts(req.params.id)
  res.json({ deleted: true })
}
