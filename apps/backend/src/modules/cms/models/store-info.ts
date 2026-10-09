import { model } from "@medusajs/framework/utils"

/**
 * Datos de la tienda editables (Admin → Tienda).
 * Singleton lógico: una sola fila con id "default" (creada por seed).
 */
const StoreInfo = model.define("store_info", {
  id: model.id().primaryKey(),
  pickup_address: model
    .text()
    .default("Manuel Carles 3059, Bº Poeta Lugones, X5008 Córdoba"),
})

export default StoreInfo
