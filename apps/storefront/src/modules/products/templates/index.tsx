import React, { Suspense } from "react"

import { listSiteMessages } from "@lib/data/site-messages"
import ImageGallery from "@modules/products/components/image-gallery"
import ProductActions from "@modules/products/components/product-actions"
import ProductBreadcrumb from "@modules/products/components/product-breadcrumb"
import ProductOnboardingCta from "@modules/products/components/product-onboarding-cta"
import ProductTabs from "@modules/products/components/product-tabs"
import RelatedProducts from "@modules/products/components/related-products"
import ProductInfo from "@modules/products/templates/product-info"
import SkeletonRelatedProducts from "@modules/skeletons/templates/skeleton-related-products"
import { notFound } from "next/navigation"
import { HttpTypes } from "@medusajs/types"

import ProductActionsWrapper from "./product-actions-wrapper"

type ProductTemplateProps = {
  product: HttpTypes.StoreProduct
  region: HttpTypes.StoreRegion
  countryCode: string
  images: HttpTypes.StoreProductImage[]
}

const ProductTemplate: React.FC<ProductTemplateProps> = async ({
  product,
  region,
  countryCode,
  images,
}) => {
  if (!product || !product.id) {
    return notFound()
  }

  const shippingBlocks = await listSiteMessages("product-shipping")

  return (
    <>
      {/*
        Orden mobile: info → galería → acciones → tabs.
        Orden desktop: tabs | galería | info + acciones.
        El wrapper derecho usa `contents` en mobile para que info y
        acciones ordenen como items independientes del flex.
      */}
      <div
        className="content-container flex flex-col small:flex-row small:items-start py-6 relative"
        data-testid="product-container"
      >
        <div className="order-4 small:order-1 flex flex-col small:sticky small:top-48 small:py-0 small:max-w-[300px] w-full py-8 gap-y-6">
          <ProductBreadcrumb
            product={product}
            className="hidden small:block"
          />
          <ProductTabs product={product} shippingBlocks={shippingBlocks} />
        </div>
        <div className="order-2 small:order-2 block w-full relative">
          <ImageGallery images={images} />
        </div>
        <div className="contents small:flex small:order-3 small:flex-col small:sticky small:top-48 small:py-0 small:max-w-[300px] w-full small:gap-y-12">
          <div className="order-1 w-full py-8 small:py-0">
            <ProductInfo product={product} />
          </div>
          <div className="order-3 flex flex-col w-full py-8 small:py-0 gap-y-12">
            <ProductOnboardingCta />
            <Suspense
              fallback={
                <ProductActions
                  disabled={true}
                  product={product}
                  region={region}
                />
              }
            >
              <ProductActionsWrapper id={product.id} region={region} />
            </Suspense>
          </div>
        </div>
      </div>
      <div
        className="content-container my-16 small:my-32"
        data-testid="related-products-container"
      >
        <Suspense fallback={<SkeletonRelatedProducts />}>
          <RelatedProducts product={product} countryCode={countryCode} />
        </Suspense>
      </div>
      {/* Espaciador: la barra fija de compra en mobile tapaba el footer */}
      <div className="h-32 small:hidden" aria-hidden="true" />
    </>
  )
}

export default ProductTemplate
