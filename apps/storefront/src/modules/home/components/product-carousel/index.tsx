import { listProducts } from "@lib/data/products"
import { HttpTypes } from "@medusajs/types"
import { Text } from "@modules/common/components/ui"
import InteractiveLink from "@modules/common/components/interactive-link"
import ProductPreview from "@modules/products/components/product-preview"

type Props = {
  title?: string | null
  subtitle?: string | null
  configuration?: {
    source?: "latest" | "collection" | "category" | "featured"
    collection_id?: string | null
    collection_handle?: string | null
    category_id?: string | null
    category_handle?: string | null
    product_ids?: string[] | null
    limit?: number
  } | null
  region: HttpTypes.StoreRegion
  countryCode: string
}

const INVENTORY_FIELDS =
  "*variants.calculated_price,+variants.inventory_quantity,+variants.manage_inventory,+variants.allow_backorder"

export default async function ProductCarousel({
  title,
  subtitle,
  configuration,
  region,
  countryCode,
}: Props) {
  const limit = configuration?.limit || 8
  const source = configuration?.source || "latest"
  const collectionId = configuration?.collection_id
  const categoryId = configuration?.category_id
  const productIds = (configuration?.product_ids || []).filter(Boolean)

  let products: HttpTypes.StoreProduct[] = []

  // For latest we fetch with no collection filter, sorted by created_at via listProductsWithSort would be better,
  // but listProducts with limit and region already returns by created_at desc by default.
  // For collection, filter by collection_id via handle or id.
  try {
    // If collection_id is actually a handle (admin writes handle), we need to resolve it.
    // We try both: if it's a handle, the API will ignore unknown id and return all, so we try to fetch collections first.
    const queryParams: Record<string, unknown> = {
      limit,
      fields: INVENTORY_FIELDS,
    }

    if (source === "collection" && collectionId) {
      // collection_id may be handle or id. We pass as collection_id, and also try handle via separate fetch if needed.
      // First attempt as id
      queryParams.collection_id = collectionId
    }

    if (source === "category" && categoryId) {
      queryParams.category_id = categoryId
    }

    if (source === "featured" && productIds.length) {
      queryParams.id = productIds
      queryParams.limit = productIds.length
    }

    const { response } = await listProducts({
      regionId: region.id,
      queryParams,
      countryCode,
    })

    products = response.products

    // If collection source and no results and we passed a handle instead of id, try to resolve handle to id via collections
    if (source === "collection" && collectionId && products.length === 0) {
      const { sdk } = await import("@lib/config")
      const { getAuthHeaders, getCacheOptions } = await import("@lib/data/cookies")
      const headers = await getAuthHeaders()
      const next = await getCacheOptions("collections")
      try {
        const { collections } = await sdk.client.fetch<{ collections: HttpTypes.StoreCollection[] }>(
          "/store/collections",
          {
            query: { handle: collectionId, fields: "id,handle" },
            headers,
            next,
            cache: "force-cache",
          }
        )
        const col = collections?.[0]
        if (col?.id) {
          const { response: r2 } = await listProducts({
            regionId: region.id,
            queryParams: {
              collection_id: col.id,
              limit,
              fields: INVENTORY_FIELDS,
            },
            countryCode,
          })
          products = r2.products
        }
      } catch {
        // ignore
      }
    }
  } catch {
    products = []
  }

  // Estrellas: respetar el orden elegido en el admin
  if (source === "featured" && productIds.length && products.length) {
    const order = new Map(productIds.map((id, i) => [id, i]))
    products = [...products].sort(
      (a, b) => (order.get(a.id) ?? 999) - (order.get(b.id) ?? 999)
    )
  }

  if (!products || products.length === 0) {
    return null
  }

  const displayTitle = title || (source === "latest" ? "Últimos Productos" : "Productos Destacados")
  const displaySubtitle = subtitle || ""

  // Determine view all link
  let viewAllHref = "/tienda"
  if (source === "collection") {
    viewAllHref = `/colecciones/${configuration?.collection_handle || collectionId}`
  } else if (source === "category") {
    viewAllHref = `/categorias/${configuration?.category_handle || categoryId}`
  }

  return (
    <div className="content-container py-12 small:py-24 border-t border-ui-border-base">
      <div className="flex justify-between items-end mb-8 gap-4">
        <div>
          <Text className="txt-xlarge font-medium">{displayTitle}</Text>
          {displaySubtitle && <Text className="txt-medium text-ui-fg-subtle mt-1">{displaySubtitle}</Text>}
        </div>
        <InteractiveLink href={viewAllHref}>Ver todos</InteractiveLink>
      </div>
      <ul className="grid grid-cols-2 small:grid-cols-4 gap-x-6 gap-y-12">
        {products.map((product) => (
          <li key={product.id}>
            <ProductPreview product={product} region={region} isFeatured />
          </li>
        ))}
      </ul>
    </div>
  )
}
