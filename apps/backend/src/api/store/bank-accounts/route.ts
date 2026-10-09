import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { CMS_MODULE } from "../../../modules/cms"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const cms = req.scope.resolve(CMS_MODULE) as any
  const accounts = await cms.listBankAccounts({ is_active: true }, { order: { created_at: "ASC" } })
  res.json({ bank_accounts: accounts })
}
