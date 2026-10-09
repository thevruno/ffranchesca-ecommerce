"use client"

import { placeOrder } from "@lib/data/cart"
import { Button, Heading, Text } from "@modules/common/components/ui"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import ErrorMessage from "@modules/checkout/components/error-message"
import { useEffect, useState } from "react"

export default function MpReturnHandler({
  status,
  cartId,
}: {
  status: "success" | "failure" | "pending"
  cartId?: string
}) {
  const [error, setError] = useState<string | null>(null)
  const [processing, setProcessing] = useState(status === "success")

  useEffect(() => {
    if (status !== "success") return
    if (!cartId) {
      setError("Falta el carrito para confirmar el pedido.")
      setProcessing(false)
      return
    }
    // Al volver de MP con pago aprobado: autorizar sesión y crear el pedido.
    // placeOrder redirige a la confirmación si todo sale bien.
    placeOrder(cartId)
      .then(() => {
        // Si no redirigió, el cart se convirtió en otro estado
        setProcessing(false)
      })
      .catch((err) => {
        setError(
          err instanceof Error
            ? err.message
            : "No pudimos confirmar tu pago. Escribinos por WhatsApp."
        )
        setProcessing(false)
      })
  }, [status, cartId])

  if (status === "failure") {
    return (
      <div className="flex flex-col gap-4 py-10 max-w-xl mx-auto">
        <Heading level="h1" className="text-3xl">
          El pago no se completó
        </Heading>
        <Text className="text-ui-fg-subtle">
          Mercado Pago rechazó o canceló el pago. No se generó ningún cargo.
          Podés reintentar con otro medio.
        </Text>
        <ErrorMessage error={error} />
        <LocalizedClientLink href="/checkout?step=payment">
          <Button size="large">Volver al pago</Button>
        </LocalizedClientLink>
      </div>
    )
  }

  if (status === "pending") {
    return (
      <div className="flex flex-col gap-4 py-10 max-w-xl mx-auto">
        <Heading level="h1" className="text-3xl">
          Pago pendiente
        </Heading>
        <Text className="text-ui-fg-subtle">
          Tu pago está en revisión en Mercado Pago. Te avisaremos por email
          cuando se acredite. Podés seguirnos por WhatsApp al 3516318939.
        </Text>
        <LocalizedClientLink href="/">
          <Button size="large" variant="secondary">
            Volver a la tienda
          </Button>
        </LocalizedClientLink>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4 py-10 max-w-xl mx-auto">
      <Heading level="h1" className="text-3xl">
        {processing ? "Confirmando tu pago…" : "Casi listo"}
      </Heading>
      {processing && (
        <Text className="text-ui-fg-subtle">
          Estamos confirmando tu pago con Mercado Pago, no cierres esta ventana…
        </Text>
      )}
      <ErrorMessage error={error} />
      {!processing && (
        <LocalizedClientLink href="/checkout?step=payment">
          <Button size="large" variant="secondary">
            Volver al checkout
          </Button>
        </LocalizedClientLink>
      )}
    </div>
  )
}
