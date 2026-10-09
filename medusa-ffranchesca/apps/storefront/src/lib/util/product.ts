import { HttpTypes } from "@medusajs/types";

export const isSimpleProduct = (product: HttpTypes.StoreProduct): boolean => {
    return product.options?.length === 1 && product.options[0].values?.length === 1;
}

/**
 * true solo cuando se sabe con certeza que no hay stock: todas las
 * variantes gestionan inventario, sin backorder y con cantidad numérica <= 0.
 * Si faltan datos (ej. listados sin inventory_quantity), no se asume nada.
 */
export const isProductOutOfStock = (
  product: HttpTypes.StoreProduct
): boolean => {
  const variants = product.variants
  if (!variants?.length) {
    return false
  }
  return variants.every(
    (v) =>
      !!v.manage_inventory &&
      !v.allow_backorder &&
      typeof v.inventory_quantity === "number" &&
      v.inventory_quantity <= 0
  )
}