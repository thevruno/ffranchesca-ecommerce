"use client"

import { addToCart } from "@lib/data/cart"
import { useIntersection } from "@lib/hooks/use-in-view"
import { getProductPrice } from "@lib/util/get-product-price"
import { convertToLocale } from "@lib/util/money"
import { HttpTypes } from "@medusajs/types"
import { Button } from "@modules/common/components/ui"
import Divider from "@modules/common/components/divider"
import AddToCartLabel from "@modules/products/components/product-actions/add-to-cart-label"
import OptionSelect from "@modules/products/components/product-actions/option-select"
import { isEqual } from "lodash"
import { useParams, usePathname, useSearchParams } from "next/navigation"
import { useEffect, useMemo, useRef, useState } from "react"
import ProductPrice from "../product-price"
import MobileActions from "./mobile-actions"
import QuantitySelector from "./quantity-selector"
import { useRouter } from "next/navigation"

type ProductActionsProps = {
  product: HttpTypes.StoreProduct
  region: HttpTypes.StoreRegion
  disabled?: boolean
}

const optionsAsKeymap = (
  variantOptions: HttpTypes.StoreProductVariant["options"]
) => {
  return variantOptions?.reduce((acc: Record<string, string>, varopt) => {
    if (varopt.option_id) acc[varopt.option_id] = varopt.value
    return acc
  }, {})
}

export default function ProductActions({
  product,
  disabled,
}: ProductActionsProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const [options, setOptions] = useState<Record<string, string | undefined>>({})
  const [isAdding, setIsAdding] = useState(false)
  const [quantity, setQuantity] = useState(1)
  const [justAdded, setJustAdded] = useState(false)
  const justAddedTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const countryCode = useParams().countryCode as string

  // If there is only 1 variant, preselect the options
  useEffect(() => {
    if (product.variants?.length === 1) {
      const variantOptions = optionsAsKeymap(product.variants[0].options)
      setOptions(variantOptions ?? {})
    }
  }, [product.variants])

  const selectedVariant = useMemo(() => {
    if (!product.variants || product.variants.length === 0) {
      return
    }

    return product.variants.find((v) => {
      const variantOptions = optionsAsKeymap(v.options)
      return isEqual(variantOptions, options)
    })
  }, [product.variants, options])

  // update the options when a variant is selected
  const setOptionValue = (optionId: string, value: string) => {
    setOptions((prev) => ({
      ...prev,
      [optionId]: value,
    }))
  }

  //check if the selected options produce a valid variant
  const isValidVariant = useMemo(() => {
    return product.variants?.some((v) => {
      const variantOptions = optionsAsKeymap(v.options)
      return isEqual(variantOptions, options)
    })
  }, [product.variants, options])

  useEffect(() => {
    const params = new URLSearchParams(searchParams.toString())
    const value = isValidVariant ? selectedVariant?.id : null

    if (params.get("v_id") === value) {
      return
    }

    if (value) {
      params.set("v_id", value)
    } else {
      params.delete("v_id")
    }

    router.replace(pathname + "?" + params.toString())
  }, [selectedVariant, isValidVariant])

  // check if the selected variant is in stock
  const inStock = useMemo(() => {
    // If we don't manage inventory, we can always add to cart
    if (selectedVariant && !selectedVariant.manage_inventory) {
      return true
    }

    // If we allow back orders on the variant, we can add to cart
    if (selectedVariant?.allow_backorder) {
      return true
    }

    // If there is inventory available, we can add to cart
    if (
      selectedVariant?.manage_inventory &&
      (selectedVariant?.inventory_quantity || 0) > 0
    ) {
      return true
    }

    // Otherwise, we can't add to cart
    return false
  }, [selectedVariant])

  const actionsRef = useRef<HTMLDivElement>(null)

  const inView = useIntersection(actionsRef, "0px")

  // cleanup del timer de animación al desmontar
  useEffect(() => {
    return () => {
      if (justAddedTimer.current) {
        clearTimeout(justAddedTimer.current)
      }
    }
  }, [])

  // tope de stock de la variante elegida (sin gestión de stock: tope 99)
  const maxQuantity = useMemo(() => {
    if (
      selectedVariant?.manage_inventory &&
      typeof selectedVariant?.inventory_quantity === "number"
    ) {
      return Math.max(selectedVariant.inventory_quantity, 1)
    }
    return 99
  }, [selectedVariant])

  // si cambia la variante, la cantidad no puede superar su stock
  useEffect(() => {
    setQuantity((q) => Math.min(Math.max(q, 1), maxQuantity))
  }, [maxQuantity])

  // total a pagar por la cantidad elegida (solo se muestra si cantidad > 1)
  const cartTotal = useMemo(() => {
    if (quantity <= 1) {
      return null
    }
    const price = getProductPrice({
      product,
      variantId: selectedVariant?.id,
    })
    const unit = price.variantPrice || price.cheapestPrice
    if (!unit) {
      return null
    }
    return convertToLocale({
      amount: unit.calculated_price_number * quantity,
      currency_code: unit.currency_code,
    })
  }, [product, selectedVariant?.id, quantity])

  // add the selected variant to the cart
  const handleAddToCart = async () => {
    if (!selectedVariant?.id) return null

    setIsAdding(true)

    await addToCart({
      variantId: selectedVariant.id,
      quantity,
      countryCode,
    })

    setIsAdding(false)

    // feedback de éxito + reset para elegir otra prenda
    setJustAdded(true)
    if (justAddedTimer.current) {
      clearTimeout(justAddedTimer.current)
    }
    justAddedTimer.current = setTimeout(() => setJustAdded(false), 1200)

    setQuantity(1)
    if ((product.variants?.length ?? 0) > 1) {
      setOptions({})
    }
  }

  return (
    <>
      <div className="flex flex-col gap-y-2" ref={actionsRef}>
        <div>
          {(product.variants?.length ?? 0) > 1 && (
            <div className="flex flex-col gap-y-4">
              {(product.options || []).map((option) => {
                return (
                  <div key={option.id}>
                    <OptionSelect
                      option={option}
                      current={options[option.id]}
                      updateOption={setOptionValue}
                      title={option.title ?? ""}
                      data-testid="product-options"
                      disabled={!!disabled || isAdding}
                    />
                  </div>
                )
              })}
              <Divider />
            </div>
          )}
        </div>

        <ProductPrice product={product} variant={selectedVariant} />

        <div className="flex items-center gap-x-3">
          <QuantitySelector
            quantity={quantity}
            max={maxQuantity}
            onChange={setQuantity}
            disabled={!!disabled || isAdding || !selectedVariant || !inStock}
          />
          <span className="txt-small text-ui-fg-subtle">
            {selectedVariant?.manage_inventory &&
            typeof selectedVariant?.inventory_quantity === "number"
              ? `${selectedVariant.inventory_quantity} disponibles`
              : ""}
          </span>
        </div>

        <Button
          onClick={handleAddToCart}
          disabled={
            !inStock ||
            !selectedVariant ||
            !!disabled ||
            isAdding ||
            !isValidVariant
          }
          variant={justAdded ? "success" : "primary"}
          className="w-full h-10"
          isLoading={isAdding}
          fillLoading
          data-testid="add-product-button"
        >
          {!selectedVariant ? (
            "Seleccioná una variante"
          ) : !inStock || !isValidVariant ? (
            "Sin stock"
          ) : justAdded ? (
            "¡Agregado!"
          ) : (
            <AddToCartLabel quantity={quantity} total={cartTotal} />
          )}
        </Button>
        <MobileActions
          product={product}
          variant={selectedVariant}
          inStock={inStock}
          quantity={quantity}
          justAdded={justAdded}
          handleAddToCart={handleAddToCart}
          isAdding={isAdding}
          show={!inView}
        />
      </div>
    </>
  )
}
