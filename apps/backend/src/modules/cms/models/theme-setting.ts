import { model } from "@medusajs/framework/utils"

/**
 * Paleta activa del storefront, editable desde el admin (Apariencia).
 * Singleton lógico: una sola fila con id "default" (creada por seed).
 * Valores válidos: "actual" (paleta original), "mauve", "lavender", "plum", "rose".
 */
const ThemeSetting = model.define("theme_setting", {
  id: model.id().primaryKey(),
  palette: model.text().default("actual"),
})

export default ThemeSetting
