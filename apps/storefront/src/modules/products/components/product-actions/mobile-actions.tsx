import { Transition } from "@headlessui/react"
import { Button, clx } from "@modules/common/components/ui"
import React, { Fragment, useMemo } from "react"

import { getProductPrice } from "@lib/util/get-product-price"
import { convertToLocale } from "@lib/util/money"
import AddToCartLabel from "@modules/products/components/product-actions/add-to-cart-label"
import { HttpTypes } from "@medusajs/types"

type MobileActionsProps = {
  product: HttpTypes.StoreProduct
  variant?: HttpTypes.StoreProductVariant
  inStock?: boolean
  quantity: number
  justAdded?: boolean
  handleAddToCart: () => void
  isAdding?: boolean
  show: boolean
}

const MobileActions: React.FC<MobileActionsProps> = ({
  product,
  variant,
  inStock,
  quantity,
  justAdded,
  handleAddToCart,
  isAdding,
  show,
}) => {
  const price = getProductPrice({
    product: product,
    variantId: variant?.id,
  })

  const selectedPrice = useMemo(() => {
    if (!price) {
      return null
    }
    const { variantPrice, cheapestPrice } = price

    return variantPrice || cheapestPrice || null
  }, [price])

  // total a pagar por la cantidad elegida (solo se muestra si cantidad > 1)
  const cartTotal =
    quantity > 1 && selectedPrice
      ? convertToLocale({
          amount: selectedPrice.calculated_price_number * quantity,
          currency_code: selectedPrice.currency_code,
        })
      : null

  return (
    <div
      className={clx("lg:hidden inset-x-0 bottom-0 fixed z-40", {
        "pointer-events-none": !show,
      })}
    >
      <Transition
        as={Fragment}
        show={show}
        enter="ease-in-out duration-300"
        enterFrom="opacity-0"
        enterTo="opacity-100"
        leave="ease-in duration-300"
        leaveFrom="opacity-100"
        leaveTo="opacity-0"
      >
        <div
          className="bg-ui-bg-base flex flex-col gap-y-3 justify-center items-center text-large-regular p-4 h-full w-full border-t border-ui-border-base"
          data-testid="mobile-actions"
        >
          <div className="flex items-center gap-x-2">
            <span data-testid="mobile-title">{product.title}</span>
            <span>—</span>
            {selectedPrice ? (
              <div className="flex items-end gap-x-2 text-ui-fg-base">
                {selectedPrice.price_type === "sale" && (
                  <p>
                    <span className="line-through text-small-regular">
                      {selectedPrice.original_price}
                    </span>
                  </p>
                )}
                <span
                  className={clx({
                    "text-ui-fg-interactive":
                      selectedPrice.price_type === "sale",
                  })}
                >
                  {selectedPrice.calculated_price}
                </span>
              </div>
            ) : (
              <div></div>
            )}
          </div>
          <Button
            onClick={handleAddToCart}
            disabled={!inStock || !variant}
            variant={justAdded ? "success" : "primary"}
            className="w-full"
            isLoading={isAdding}
            fillLoading
            data-testid="mobile-cart-button"
          >
            {!variant ? (
              "Seleccioná una variante"
            ) : !inStock ? (
              "Sin stock"
            ) : justAdded ? (
              "¡Agregado!"
            ) : (
              <AddToCartLabel quantity={quantity} total={cartTotal} />
            )}
          </Button>
        </div>
      </Transition>
    </div>
  )
}

export default MobileActions
