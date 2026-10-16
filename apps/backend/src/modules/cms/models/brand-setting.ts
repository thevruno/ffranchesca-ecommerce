import { model } from "@medusajs/framework/utils"

/**
 * Marca de la tienda (nombre + logo), editable desde el admin.
 * Singleton lógico: una sola fila con id "default" (creada por seed).
 */
export const LOGO_SIZES = ["small", "medium", "large"] as const
export type LogoSize = (typeof LOGO_SIZES)[number]

const BrandSetting = model.define("brand_setting", {
  id: model.id().primaryKey(),
  store_name: model.text().default("FFRANCHESCA"),
  logo_url: model.text().nullable(),
  logo_size: model.text().default("medium"),
})

export default BrandSetting
