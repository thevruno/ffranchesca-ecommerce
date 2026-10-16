type AddToCartLabelProps = {
  quantity: number
  /** Total formateado (ej. "$30.000"). Null = no mostrar nada extra. */
  total: string | null
}

/**
 * Contenido del botón "Agregar al carrito".
 * - Cantidad 1: solo el texto, centrado como siempre.
 * - Cantidad 2+: texto a la izquierda y total a la derecha, en una línea.
 * La cantidad ya la ve el usuario en el selector +/-, acá no se repite.
 */
export default function AddToCartLabel({
  quantity,
  total,
}: AddToCartLabelProps) {
  if (quantity <= 1 || !total) {
    return <>Agregar al carrito</>
  }

  return (
    <span className="flex w-full items-center justify-between gap-x-3 whitespace-nowrap">
      <span>Agregar al carrito</span>
      <span aria-live="polite" className="font-semibold tabular-nums">
        {total}
      </span>
    </span>
  )
}
