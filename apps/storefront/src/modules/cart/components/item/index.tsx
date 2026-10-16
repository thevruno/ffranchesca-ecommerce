"use client"

import { Table, Text } from "@modules/common/components/ui"
import { deleteLineItem, updateLineItem } from "@lib/data/cart"
import { HttpTypes } from "@medusajs/types"
import ErrorMessage from "@modules/checkout/components/error-message"
import DeleteButton from "@modules/common/components/delete-button"
import LineItemOptions from "@modules/common/components/line-item-options"
import LineItemPrice from "@modules/common/components/line-item-price"
import LineItemUnitPrice from "@modules/common/components/line-item-unit-price"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import Spinner from "@modules/common/icons/spinner"
import Thumbnail from "@modules/products/components/thumbnail"
import { Trash } from "@medusajs/icons"
import { useState } from "react"

type ItemProps = {
  item: HttpTypes.StoreCartLineItem
  type?: "full" | "preview"
  currencyCode: string
}

const Item = ({ item, type = "full", currencyCode }: ItemProps) => {
  const [updating, setUpdating] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const maxQuantity =
    item.variant?.manage_inventory &&
    typeof item.variant?.inventory_quantity === "number"
      ? Math.max(item.variant.inventory_quantity, 1)
      : 99

  const changeQuantity = async (quantity: number) => {
    setError(null)
    setUpdating(true)

    await updateLineItem({
      lineId: item.id,
      quantity,
    })
      .catch((err) => {
        setError(err.message)
      })
      .finally(() => {
        setUpdating(false)
      })
  }

  const handleDelete = async () => {
    setError(null)
    setDeleting(true)

    await deleteLineItem(item.id)
      .catch((err) => {
        setError(err.message)
      })
      .finally(() => {
        setDeleting(false)
      })
  }

  // Vista compacta del checkout (sin cambios).
  if (type === "preview") {
    return (
      <Table.Row className="w-full" data-testid="product-row">
        <Table.Cell className="!pl-0 p-4 w-24">
          <LocalizedClientLink
            href={`/productos/${item.product_handle}`}
            className="flex w-16"
          >
            <Thumbnail
              thumbnail={item.thumbnail}
              images={item.variant?.product?.images}
              size="square"
            />
          </LocalizedClientLink>
        </Table.Cell>

        <Table.Cell className="text-left">
          <Text
            className="txt-medium-plus text-ui-fg-base"
            data-testid="product-title"
          >
            {item.product_title}
          </Text>
          <LineItemOptions
            variant={item.variant}
            data-testid="product-variant"
          />
        </Table.Cell>

        <Table.Cell className="!pr-0">
          <span className="flex flex-col items-end h-full justify-center">
            <span className="flex gap-x-1 ">
              <Text className="text-ui-fg-muted">{item.quantity}x </Text>
              <LineItemUnitPrice
                item={item}
                style="tight"
                currencyCode={currencyCode}
              />
            </span>
            <LineItemPrice
              item={item}
              style="tight"
              currencyCode={currencyCode}
            />
          </span>
        </Table.Cell>
      </Table.Row>
    )
  }

  // Card del carrito: foto | título+variante+remover | precio+stepper.
  return (
    <div
      className="flex gap-4 py-6 border-b border-ui-border-base last:border-b-0"
      data-testid="product-row"
    >
      <LocalizedClientLink
        href={`/productos/${item.product_handle}`}
        className="flex w-20 small:w-24 shrink-0"
      >
        <Thumbnail
          thumbnail={item.thumbnail}
          images={item.variant?.product?.images}
          size="square"
        />
      </LocalizedClientLink>

      <div className="flex-1 flex flex-col min-w-0">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Text
              className="txt-medium-plus text-ui-fg-base"
              data-testid="product-title"
            >
              {item.product_title}
            </Text>
            <LineItemOptions
              variant={item.variant}
              data-testid="product-variant"
            />
          </div>
          <LineItemUnitPrice
            item={item}
            style="tight"
            currencyCode={currencyCode}
          />
        </div>

        <div className="flex items-center justify-between mt-3">
          <DeleteButton id={item.id} data-testid="product-delete-button">
            Remover
          </DeleteButton>
          <div
            className="flex items-center border border-ui-border-base rounded-full h-10"
            data-testid="cart-qty-stepper"
          >
            {item.quantity <= 1 ? (
              <button
                type="button"
                aria-label="Eliminar producto"
                disabled={updating || deleting}
                onClick={handleDelete}
                className="w-10 h-full flex items-center justify-center text-ui-fg-subtle hover:text-ui-fg-base disabled:opacity-30 transition-colors"
                data-testid="cart-qty-delete"
              >
                {deleting ? (
                  <Spinner className="animate-spin" />
                ) : (
                  <Trash />
                )}
              </button>
            ) : (
              <button
                type="button"
                aria-label="Quitar uno"
                disabled={updating || deleting}
                onClick={() => changeQuantity(item.quantity - 1)}
                className="w-10 h-full flex items-center justify-center text-lg text-ui-fg-subtle hover:text-ui-fg-base disabled:opacity-30 transition-colors"
                data-testid="cart-qty-decrement"
              >
                −
              </button>
            )}
            <span
              className="w-8 text-center txt-small-plus"
              data-testid="cart-qty-value"
            >
              {updating ? (
                <Spinner className="animate-spin mx-auto" />
              ) : (
                item.quantity
              )}
            </span>
            <button
              type="button"
              aria-label="Agregar uno"
              disabled={
                updating || deleting || item.quantity >= maxQuantity
              }
              onClick={() => changeQuantity(item.quantity + 1)}
              className="w-10 h-full flex items-center justify-center text-lg text-ui-fg-subtle hover:text-ui-fg-base disabled:opacity-30 transition-colors"
              data-testid="cart-qty-increment"
            >
              +
            </button>
          </div>
        </div>
        <ErrorMessage error={error} data-testid="product-error-message" />
      </div>
    </div>
  )
}

export default Item
