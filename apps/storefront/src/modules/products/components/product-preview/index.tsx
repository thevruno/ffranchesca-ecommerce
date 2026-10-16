import { Text, clx } from "@modules/common/components/ui"
import { getProductPrice } from "@lib/util/get-product-price"
import { isProductOutOfStock } from "@lib/util/product"
import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import HoverGallery from "../hover-gallery"
import PreviewPrice from "./price"

export default async function ProductPreview({
  product,
  isFeatured,
  region: _region,
}: {
  product: HttpTypes.StoreProduct
  isFeatured?: boolean
  region: HttpTypes.StoreRegion
}) {
  // const pricedProduct = await listProducts({
  //   regionId: region.id,
  //   queryParams: { id: [product.id!] },
  // }).then(({ response }) => response.products[0])

  // if (!pricedProduct) {
  //   return null
  // }

  const { cheapestPrice } = getProductPrice({
    product,
  })

  const inStock = !isProductOutOfStock(product)

  const galleryImages = [
    product.thumbnail,
    ...(product.images?.map((i) => i.url) || []),
  ].filter((url, i, arr): url is string => !!url && arr.indexOf(url) === i)

  return (
    <LocalizedClientLink href={`/productos/${product.handle}`} className="group">
      <div data-testid="product-wrapper" className="relative">
        {!inStock && (
          <span
            data-testid="product-out-of-stock-pill"
            className="absolute top-2 left-2 z-10 bg-ui-fg-base text-white txt-xsmall px-2.5 py-1 rounded-full"
          >
            Sin stock
          </span>
        )}
        <div
          className={clx(
            "relative w-full overflow-hidden p-4 bg-ui-bg-subtle shadow-elevation-card-rest rounded-large group-hover:shadow-elevation-card-hover transition-shadow ease-in-out duration-150",
            {
              "aspect-[11/14]": isFeatured,
              "aspect-[9/16]": !isFeatured,
            }
          )}
        >
          <HoverGallery images={galleryImages} />
        </div>
        <div className="flex txt-compact-medium mt-4 justify-between">
          <Text className="text-ui-fg-subtle" data-testid="product-title">
            {product.title}
          </Text>
          <div className="flex items-center gap-x-2">
            {cheapestPrice && <PreviewPrice price={cheapestPrice} />}
          </div>
        </div>
      </div>
    </LocalizedClientLink>
  )
}
