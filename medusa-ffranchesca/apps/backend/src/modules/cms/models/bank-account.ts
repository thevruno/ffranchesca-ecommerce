import { model } from "@medusajs/framework/utils"

const BankAccount = model.define("bank_account", {
  id: model.id().primaryKey(),
  alias: model.text(),
  cbu: model.text(),
  titular: model.text(),
  banco: model.text().nullable(),
  cuit: model.text().nullable(),
  whatsapp: model.text().nullable(),
  is_active: model.boolean().default(true),
})

export default BankAccount
