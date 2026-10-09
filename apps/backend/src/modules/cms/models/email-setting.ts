import { model } from "@medusajs/framework/utils"

/**
 * Remitente de emails, editable desde el admin.
 * Singleton lógico: una sola fila con id "default" (creada por seed).
 */
const EmailSetting = model.define("email_setting", {
  id: model.id().primaryKey(),
  from_name: model.text().default("Ffranchesca"),
  from_email: model.text().default("ventas@ffranchesca.com"),
  reply_to: model.text().nullable(),
})

export default EmailSetting
