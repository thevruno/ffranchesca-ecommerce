"use client"
import { Button, Heading, Text, Input } from "@modules/common/components/ui"
import { HttpTypes } from "@medusajs/types"
import Whatsapp from "@modules/common/icons/whatsapp"
import { useEffect, useState } from "react"

type Props = {
  order: HttpTypes.StoreOrder
}

const FALLBACK_PICKUP_ADDRESS =
  "Manuel Carles 3059, Bº Poeta Lugones, X5008 Córdoba"

export default function PostOrderActions({ order }: Props) {
  const shippingName = order.shipping_methods?.[0]?.name?.toLowerCase() || ""
  const isCustomerDelivery = shippingName.includes("delivery por cuenta") || shippingName.includes("cliente")
  const isRetiro = shippingName.includes("retiro")
  const paymentProvider = (order as any).payment_collections?.[0]?.payment_sessions?.[0]?.provider_id || (order as any).payment_collection?.payment_sessions?.[0]?.provider_id || ""
  const isPending = paymentProvider.includes("pending") || paymentProvider.includes("bank_transfer")
  const whatsapp = "3516318939"
  const [proofUrl, setProofUrl] = useState("")
  const [uploading, setUploading] = useState(false)
  const [uploaded, setUploaded] = useState((order.metadata as any)?.payment_proof_url || "")
  const [pickupAddress, setPickupAddress] = useState(FALLBACK_PICKUP_ADDRESS)

  // Punto de retiro editable (Admin → Tienda)
  useEffect(() => {
    if (!isRetiro) return
    const backendUrl =
      process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || "http://localhost:9000"
    fetch(`${backendUrl}/store/store-info`, {
      headers: {
        "x-publishable-api-key":
          process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || "",
      },
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.pickup_address) setPickupAddress(d.pickup_address)
      })
      .catch(() => {})
  }, [isRetiro])

  const whatsappLink = `https://wa.me/549${whatsapp}?text=${encodeURIComponent(
    `Hola Ffranchesca! Pedido #${order.display_id} - ${isCustomerDelivery ? `Mi delivery (${(order.metadata as any)?.customer_delivery_provider || "PedidosYa"}) está en camino` : isPending ? `Envío comprobante de pago` : `Consulta sobre mi pedido`} - ID ${order.id}`
  )}`

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const form = new FormData()
      form.append("files", file)
      form.append("order_id", order.id)
      form.append("provider", paymentProvider)
      const backendUrl =
        process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || "http://localhost:9000"
      const res = await fetch(`${backendUrl}/store/payment-proof`, {
        method: "POST",
        headers: {
          "x-publishable-api-key":
            process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || "",
        },
        body: form,
      })
      const data = await res.json()
      if (data.proof_url) {
        setUploaded(data.proof_url)
      } else {
        setUploaded(file.name)
      }
    } catch {
      setUploaded(file.name)
    } finally {
      setUploading(false)
    }
  }

  const handleProofUrlSave = async () => {
    if (!proofUrl.trim()) return
    setUploading(true)
    try {
      const backendUrl =
        process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || "http://localhost:9000"
      const res = await fetch(`${backendUrl}/store/payment-proof`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-publishable-api-key": process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || "" },
        body: JSON.stringify({ order_id: order.id, proof_url: proofUrl, provider: paymentProvider }),
      })
      const data = await res.json()
      setUploaded(data.proof_url)
      setProofUrl("")
    } catch {}
    setUploading(false)
  }

  if (!isCustomerDelivery && !isRetiro && !isPending) return null

  return (
    <div className="border rounded-lg p-6 flex flex-col gap-4 bg-amber-50">
      <Heading level="h2" className="text-xl">¿Necesitás coordinar?</Heading>

      {isRetiro && (
        <div>
          <Text className="font-medium">Retiro en taller</Text>
          <Text className="text-ui-fg-subtle text-small">{pickupAddress}. Sin costo. Escribinos por WhatsApp para coordinar día y horario.</Text>
          <a href={whatsappLink} target="_blank" className="inline-flex mt-2">
            <Button variant="secondary">
              <span className="inline-flex items-center gap-x-2">
                <Whatsapp size="18" />
                Avisar por WhatsApp
              </span>
            </Button>
          </a>
        </div>
      )}

      {isCustomerDelivery && (
        <div>
          <Text className="font-medium">Delivery contratado por vos</Text>
          <Text className="text-ui-fg-subtle text-small">
            Coordiná tu delivery (PedidosYa/Uber/Cabify) para que retire en Poeta Lugones. Cuando esté en camino, avisanos por WhatsApp con mínima fricción.
          </Text>
          <a href={whatsappLink} target="_blank" className="inline-flex mt-2">
            <Button variant="secondary">
              <span className="inline-flex items-center gap-x-2">
                <Whatsapp size="18" />
                Avisar que el delivery viene en camino
              </span>
            </Button>
          </a>
          <Text className="text-xsmall text-ui-fg-subtle mt-1">Proveedor: {(order.metadata as any)?.customer_delivery_provider || "—"} {(order.metadata as any)?.customer_delivery_note ? `— Nota: ${(order.metadata as any).customer_delivery_note}` : ""}</Text>
        </div>
      )}

      {isPending && (
        <div className="border-t pt-4">
          <Text className="font-medium">Comprobante de pago</Text>
          <Text className="text-small text-ui-fg-subtle">Subí el comprobante de transferencia o avisá por WhatsApp.</Text>
          {uploaded && (
            <div className="mt-2 p-2 bg-white rounded border">
              <Text className="text-xsmall">Comprobante guardado:</Text>
              <a href={uploaded} target="_blank" className="text-ui-fg-interactive underline break-all text-small">{uploaded}</a>
            </div>
          )}
          <div className="mt-3 flex gap-2">
            <Input placeholder="https://... URL del comprobante" value={proofUrl} onChange={(e) => setProofUrl(e.target.value)} />
            <Button variant="secondary" onClick={handleProofUrlSave} isLoading={uploading}>Guardar URL</Button>
          </div>
          <div className="mt-2">
            <Input type="file" accept="image/*,application/pdf" onChange={handleUpload} />
          </div>
          <a href={whatsappLink} target="_blank" className="inline-flex mt-3">
            <Button variant="primary">
              <span className="inline-flex items-center gap-x-2">
                <Whatsapp size="18" />
                Enviar por WhatsApp
              </span>
            </Button>
          </a>
        </div>
      )}

      {!isPending && isCustomerDelivery && (
        <div className="mt-2">
          <a href={whatsappLink} target="_blank" className="text-ui-fg-interactive underline text-small">¿Dudas? Escribinos al {whatsapp}</a>
        </div>
      )}
    </div>
  )
}
