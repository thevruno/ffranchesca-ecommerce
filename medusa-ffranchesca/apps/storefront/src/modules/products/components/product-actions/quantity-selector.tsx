"use client"

import { clx } from "@modules/common/components/ui"

type QuantitySelectorProps = {
  quantity: number
  max: number
  onChange: (qty: number) => void
  disabled?: boolean
}

/** Input de cantidad: mínimo 1, nunca supera el stock (max). */
const QuantitySelector = ({
  quantity,
  max,
  onChange,
  disabled,
}: QuantitySelectorProps) => {
  const clamp = (value: number) => {
    if (Number.isNaN(value)) return 1
    return Math.min(Math.max(Math.floor(value), 1), Math.max(max, 1))
  }

  return (
    <div
      className="flex items-center border border-ui-border-base rounded-rounded h-10 w-32"
      data-testid="quantity-selector"
    >
      <button
        type="button"
        aria-label="Quitar uno"
        disabled={disabled || quantity <= 1}
        onClick={() => onChange(clamp(quantity - 1))}
        className="flex-1 h-full flex items-center justify-center text-ui-fg-subtle hover:text-ui-fg-base disabled:opacity-30 text-lg"
        data-testid="quantity-decrement"
      >
        −
      </button>
      <input
        type="number"
        aria-label="Cantidad"
        min={1}
        max={Math.max(max, 1)}
        value={quantity}
        disabled={disabled}
        onChange={(e) => onChange(clamp(parseInt(e.target.value, 10)))}
        onBlur={(e) => {
          if (!e.target.value) onChange(1)
        }}
        className="w-10 h-full text-center bg-transparent outline-none txt-small-plus [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
        data-testid="quantity-input"
      />
      <button
        type="button"
        aria-label="Agregar uno"
        disabled={disabled || quantity >= Math.max(max, 1)}
        onClick={() => onChange(clamp(quantity + 1))}
        className={clx(
          "flex-1 h-full flex items-center justify-center text-ui-fg-subtle hover:text-ui-fg-base disabled:opacity-30 text-lg"
        )}
        data-testid="quantity-increment"
      >
        +
      </button>
    </div>
  )
}

export default QuantitySelector
