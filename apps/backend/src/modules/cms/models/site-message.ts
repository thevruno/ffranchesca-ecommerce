import { model } from "@medusajs/framework/utils"

/**
 * Contenidos editables del storefront (Admin → Contenidos).
 * `slot`: "product-shipping" (bloques del tab Envío y Devoluciones en la
 * ficha de producto) o "announcement" (items de la barra superior).
 * `icon`: clave del set fijo que el storefront mapea a iconos
 * (truck | card | refresh | back | shield | chat | tag | check | pin).
 */
const SiteMessage = model.define("site_message", {
  id: model.id().primaryKey(),
  slot: model.text(),
  title: model.text(),
  body: model.text().nullable(),
  icon: model.text().default("check"),
  link: model.text().nullable(),
  is_active: model.boolean().default(true),
  rank: model.number().default(0),
})

export default SiteMessage
