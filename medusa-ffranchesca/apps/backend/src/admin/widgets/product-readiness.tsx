import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { CheckCircleSolid, XCircleSolid } from "@medusajs/icons"
import { Container, Heading, Text } from "@medusajs/ui"

type Check = { ok: boolean | null; label: string; hint: string }

/**
 * Checklist "¿Listo para vender?" en la ficha del producto.
 * Detecta las causas típicas de producto invisible o incompleto.
 */
const ProductReadinessWidget = ({ data: product }: { data?: any }) => {
  if (!product?.id) return null

  const variants = product.variants || []
  const hasVariantsField = variants.length > 0

  const priceKnown = variants.some((v: any) => v.prices)
  const hasPrice =
    !hasVariantsField || !priceKnown
      ? null
      : variants.some((v: any) =>
          (v.prices || []).some(
            (pr: any) => pr.currency_code === "ars" && Number(pr.amount) > 0
          )
        )

  const stockKnown = variants.some(
    (v: any) => v.manage_inventory !== undefined
  )
  const hasStock =
    !hasVariantsField || !stockKnown
      ? null
      : variants.some(
          (v: any) =>
            !v.manage_inventory || Number(v.inventory_quantity || 0) > 0
        )

  const checks: Check[] = [
    {
      ok: product.status ? product.status === "published" : null,
      label: "Publicado",
      hint: "En borrador no se ve en la tienda.",
    },
    {
      ok: product.sales_channels
        ? product.sales_channels.length > 0
        : null,
      label: "En canal Tienda Online",
      hint: "Sin canal asignado es invisible aunque esté publicado.",
    },
    {
      ok: product.categories ? product.categories.length > 0 : null,
      label: "Con categoría",
      hint: "Sin categoría no aparece en el menú ni filtros.",
    },
    {
      ok: hasPrice,
      label: "Precio ARS en variantes",
      hint: "Cada variante necesita su precio en pesos.",
    },
    {
      ok: hasStock,
      label: "Stock en Córdoba",
      hint: "Sin stock muestra 'Sin stock' o no se puede comprar.",
    },
    {
      ok:
        product.weight !== undefined && product.weight !== null
          ? Number(product.weight) > 0
          : null,
      label: "Peso cargado",
      hint: "Correo cotiza por peso; sin peso falla el envío.",
    },
  ]

  const evaluated = checks.filter((c) => c.ok !== null)
  const allOk = evaluated.length > 0 && evaluated.every((c) => c.ok)

  return (
    <Container className="p-0">
      <div className="px-6 py-4 border-b">
        <Heading level="h2">
          {allOk ? "Listo para vender ✓" : "Revisar antes de vender"}
        </Heading>
      </div>
      <div className="px-6 py-4 flex flex-col gap-2">
        {checks.map(
          (c) =>
            c.ok !== null && (
              <div key={c.label} className="flex items-start gap-2">
                {c.ok ? (
                  <CheckCircleSolid className="text-ui-fg-interactive shrink-0 mt-0.5" />
                ) : (
                  <XCircleSolid className="text-ui-tag-red-icon shrink-0 mt-0.5" />
                )}
                <div>
                  <Text className="text-small font-medium">{c.label}</Text>
                  {!c.ok && (
                    <Text className="text-xsmall text-ui-fg-subtle">
                      {c.hint}
                    </Text>
                  )}
                </div>
              </div>
            )
        )}
        <Text className="text-xsmall text-ui-fg-subtle mt-2">
          Manejador = URL (/products/…). Tipo = clasificación interna (Corpiño…).
          Etiquetas = palabras para búsqueda, no marca. Kit de inventario =
          solo para sets que descuentan de otros productos. SKU siempre.
        </Text>
      </div>
    </Container>
  )
}

export const config = defineWidgetConfig({
  zone: "product.details.after",
})

export default ProductReadinessWidget
