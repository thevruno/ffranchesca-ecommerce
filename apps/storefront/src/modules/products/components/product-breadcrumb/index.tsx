import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

/**
 * Productos / [Categoría] / [Colección] / Título.
 * Categoría y colección solo si existen.
 */
const ProductBreadcrumb = ({
  product,
  className,
}: {
  product: HttpTypes.StoreProduct
  className?: string
}) => {
  const category = product.categories?.[0]
  const collection = product.collection

  return (
    <nav
      aria-label="Migas de pan"
      data-testid="product-breadcrumb"
      className={className}
    >
      <ol className="flex items-center gap-x-1.5 txt-small text-ui-fg-subtle">
        <li>
          <LocalizedClientLink
            href="/tienda"
            className="text-ui-fg-muted hover:text-ui-fg-subtle transition-colors"
          >
            Productos
          </LocalizedClientLink>
        </li>
        {category && (
          <>
            <li aria-hidden="true">/</li>
            <li>
              <LocalizedClientLink
                href={`/categorias/${category.handle}`}
                className="text-ui-fg-muted hover:text-ui-fg-subtle transition-colors"
              >
                {category.name}
              </LocalizedClientLink>
            </li>
          </>
        )}
        {collection && (
          <>
            <li aria-hidden="true">/</li>
            <li>
              <LocalizedClientLink
                href={`/colecciones/${collection.handle}`}
                className="text-ui-fg-muted hover:text-ui-fg-subtle transition-colors"
              >
                {collection.title}
              </LocalizedClientLink>
            </li>
          </>
        )}
        <li aria-hidden="true">/</li>
        <li
          aria-current="page"
          className="text-ui-fg-base truncate max-w-[160px] small:max-w-[220px]"
        >
          {product.title}
        </li>
      </ol>
    </nav>
  )
}

export default ProductBreadcrumb
