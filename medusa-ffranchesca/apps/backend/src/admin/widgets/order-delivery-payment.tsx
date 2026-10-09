import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { Container, Heading, Text, Button } from "@medusajs/ui"

type OrderData = {
  id: string
  display_id: number
  shipping_methods?: { name?: string }[]
  payment_collections?: { payment_sessions?: { provider_id?: string }[] }[]
  metadata?: Record<string, unknown>
}

type Props = {
  data: OrderData
}

const OrderDeliveryPaymentWidget = ({ data }: Props) => {
  const order = data as OrderData
  const shippingName = order.shipping_methods?.[0]?.name || ""
  const paymentProvider = order.payment_collections?.[0]?.payment_sessions?.[0]?.provider_id || ""
  const isCustomerDelivery = shippingName.toLowerCase().includes("delivery por cuenta") || shippingName.toLowerCase().includes("cliente")
  const isRetiro = shippingName.toLowerCase().includes("retiro")
  const isBank = paymentProvider.includes("bank_transfer")
  const isPending = paymentProvider.includes("pending")
  const proofUrl = (order.metadata as any)?.payment_proof_url as string | undefined
  const deliveryProvider = (order.metadata as any)?.customer_delivery_provider as string | undefined
  const deliveryNote = (order.metadata as any)?.customer_delivery_note as string | undefined
  const isSucursal = shippingName.toLowerCase().includes("sucursal")
  const agencyCode = (order.metadata as any)?.correo_agency_code as string | undefined
  const agencyName = (order.metadata as any)?.correo_agency_name as string | undefined

  if (!isCustomerDelivery && !isRetiro && !isBank && !isPending && !proofUrl && !isSucursal) {
    return null
  }

  return (
    <Container className="p-0">
      <div className="px-6 py-4 flex flex-col gap-4">
        <Heading level="h2">Entrega y Pago — Info Adicional</Heading>

        {(isCustomerDelivery || isRetiro || isSucursal) && (
          <div className="rounded-lg border p-3 bg-ui-bg-subtle">
            <Text className="font-medium">Método de entrega</Text>
            <Text>{shippingName}</Text>
            {isSucursal && (
              <>
                {agencyCode || agencyName ? (
                  <Text>
                    Sucursal: {agencyName || ""} {agencyCode ? `(${agencyCode})` : ""}
                  </Text>
                ) : (
                  <Text className="text-small text-ui-fg-error">
                    Sin sucursal seleccionada — pedir al cliente por WhatsApp 3516318939.
                  </Text>
                )}
                <Text className="text-small text-ui-fg-subtle mt-1">
                  Crear el envío en MiCorreo con deliveryType S y agency {agencyCode || "—"}.
                </Text>
              </>
            )}
            {isCustomerDelivery && (
              <>
                {deliveryProvider && <Text>Proveedor: {deliveryProvider}</Text>}
                {deliveryNote && <Text>Nota: {deliveryNote}</Text>}
                <Text className="text-small text-ui-fg-subtle mt-1">
                  Cliente coordina delivery. Esperar contacto por WhatsApp 3516318939 y entregar cuando el delivery llegue.
                </Text>
                <a
                  href={`https://wa.me/5493516318939?text=Pedido%20%23${order.display_id}%20—%20Delivery%20${deliveryProvider || ""}`}
                  target="_blank"
                  className="inline-flex mt-2 text-ui-fg-interactive underline text-small"
                >
                  Abrir WhatsApp
                </a>
              </>
            )}
            {isRetiro && (
              <Text className="text-small text-ui-fg-subtle mt-1">
                Retiro en taller: Manuel Carles 3059, Bº Poeta Lugones, X5008 Córdoba. Sin costo. Coordinar por WhatsApp 3516318939.
              </Text>
            )}
          </div>
        )}

        {(isBank || isPending) && (
          <div className="rounded-lg border p-3 bg-ui-bg-subtle">
            <Text className="font-medium">Método de pago</Text>
            <Text>{paymentProvider}</Text>
            {isBank && <Text className="text-small">Revisar comprobante de transferencia en metadata o solicitar por WhatsApp.</Text>}
            {isPending && <Text className="text-small">Pago pendiente — esperar comprobante.</Text>}
            {proofUrl ? (
              <div className="mt-2">
                <Text className="text-small">Comprobante:</Text>
                <a href={proofUrl} target="_blank" className="text-ui-fg-interactive underline break-all">
                  {proofUrl}
                </a>
                <div className="mt-2">
                  <img src={proofUrl} alt="Comprobante" className="max-w-xs rounded border" />
                </div>
              </div>
            ) : (
              <Text className="text-small text-ui-fg-subtle">Sin comprobante aún. Pedir por WhatsApp 3516318939.</Text>
            )}
          </div>
        )}
      </div>
    </Container>
  )
}

export const config = defineWidgetConfig({
  zone: "order.details.after",
})

export default OrderDeliveryPaymentWidget
