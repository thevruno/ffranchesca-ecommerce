"use client"
import { RadioGroup } from "@headlessui/react"
import {
  isBankTransfer,
  isManualPickup,
  isMercadoPagoCheckoutPro,
  paymentInfoMap,
} from "@lib/constants"
import { initiatePaymentSession } from "@lib/data/cart"
import { CheckCircleSolid, CreditCard } from "@medusajs/icons"
import ErrorMessage from "@modules/checkout/components/error-message"
import Whatsapp from "@modules/common/icons/whatsapp"
import PaymentContainer from "@modules/checkout/components/payment-container"
import Divider from "@modules/common/components/divider"
import {
  Button,
  Container,
  Heading,
  Text,
  clx,
} from "@modules/common/components/ui"
import { HttpTypes } from "@medusajs/types"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useCallback, useEffect, useMemo, useState } from "react"

// Métodos ofrecidos en el checkout (el resto de providers de la región se ocultan)
const isOffered = (id: string) =>
  isBankTransfer(id) || isMercadoPagoCheckoutPro(id) || isManualPickup(id)

const Payment = ({
  cart,
  availablePaymentMethods,
}: {
  cart: HttpTypes.StoreCart
  availablePaymentMethods: { id: string }[]
}) => {
  const activeSession = cart.payment_collection?.payment_sessions?.find(
    (paymentSession) => paymentSession.status === "pending"
  )

  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState(
    activeSession?.provider_id ?? ""
  )
  const [bankAccount, setBankAccount] = useState<any>(null)

  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  const isOpen = searchParams.get("step") === "payment"

  const pickupSelected = cart.shipping_methods?.some(
    (m) =>
      m.name?.toLowerCase().includes("retiro") ||
      m.name?.toLowerCase().includes("taller")
  )

  const offeredMethods = (availablePaymentMethods || []).filter(
    (m) =>
      isOffered(m.id) &&
      // Efectivo solo si está seleccionado Retiro en taller: ni se muestra
      (!isManualPickup(m.id) || pickupSelected)
  )
  const bankSelected = isBankTransfer(selectedPaymentMethod)
  const mpSelected = isMercadoPagoCheckoutPro(selectedPaymentMethod)
  const pickupPaySelected = isManualPickup(selectedPaymentMethod)

  // Si cambia el envío y deja de ser retiro, deseleccionar efectivo
  useEffect(() => {
    if (!pickupSelected && pickupPaySelected) {
      setSelectedPaymentMethod("")
    }
  }, [pickupSelected, pickupPaySelected])

  useEffect(() => {
    if (!bankSelected) return
    const backendUrl =
      process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || "http://localhost:9000"
    fetch(`${backendUrl}/store/bank-accounts`, {
      headers: {
        "x-publishable-api-key":
          process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || "",
      },
    })
      .then((r) => r.json())
      .then((d) => setBankAccount(d.bank_accounts?.[0] || null))
      .catch(() => {})
  }, [bankSelected])

  const setPaymentMethod = async (method: string) => {
    setError(null)
    setSelectedPaymentMethod(method)
  }

  // WhatsApp del taller para avisar la transferencia (anti-estafa: sin CBU acá)
  const bankWhatsappLink = useMemo(() => {
    const raw = String(bankAccount?.whatsapp || "3516318939").replace(/\D/g, "")
    const number = raw.startsWith("549")
      ? raw
      : raw.length === 10
      ? `549${raw}`
      : raw
    if (!number) return null
    const text = encodeURIComponent(
      `Hola! Vengo del checkout de la tienda y voy a pagar por transferencia.${
        cart.email ? ` Mi email es ${cart.email}.` : ""
      }`
    )
    return `https://wa.me/${number}?text=${text}`
  }, [bankAccount, cart.email])

  const paidByGiftcard = !!(
    (cart as unknown as Record<string, unknown>)?.gift_cards &&
    ((cart as unknown as Record<string, unknown>)?.gift_cards as unknown[])
      ?.length > 0 &&
    cart?.total === 0
  )

  const paymentReady =
    (activeSession && (cart?.shipping_methods?.length ?? 0) !== 0) ||
    paidByGiftcard

  const createQueryString = useCallback(
    (name: string, value: string) => {
      const params = new URLSearchParams(searchParams)
      params.set(name, value)
      return params.toString()
    },
    [searchParams]
  )

  const handleEdit = () => {
    router.push(pathname + "?" + createQueryString("step", "payment"), {
      scroll: false,
    })
  }

  const handleSubmit = async () => {
    // Efectivo solo con Retiro en taller
    if (pickupPaySelected && !pickupSelected) {
      setError("El pago en efectivo solo está disponible con Retiro en taller")
      return
    }
    setIsLoading(true)
    try {
      const checkActiveSession =
        activeSession?.provider_id === selectedPaymentMethod

      if (!checkActiveSession) {
        // Checkout Pro necesita una foto del cart (el provider no ve otros módulos)
        const snapshot = mpSelected
          ? {
              cart_id: cart.id,
              email: cart.email,
              currency_code: cart.currency_code,
              total: cart.total,
              items: (cart.items || []).map((it: any) => ({
                title: it.title || it.variant_title || "Producto",
                quantity: it.quantity || 1,
                unit_price: it.unit_price ?? 0,
              })),
            }
          : undefined
        await initiatePaymentSession(cart, {
          provider_id: selectedPaymentMethod,
          // Checkout Pro necesita el cart_id para armar la orden de MP
          data: snapshot as any,
        } as any)
      }

      return router.push(pathname + "?" + createQueryString("step", "review"), {
        scroll: false,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    setError(null)
  }, [isOpen])

  return (
    <div className="bg-white">
      <div className="flex flex-row items-center justify-between mb-6">
        <Heading
          level="h2"
          className={clx(
            "flex flex-row text-3xl-regular gap-x-2 items-baseline",
            {
              "opacity-50 pointer-events-none select-none":
                !isOpen && !paymentReady,
            }
          )}
        >
          Pago
          {!isOpen && paymentReady && <CheckCircleSolid />}
        </Heading>
        {!isOpen && paymentReady && (
          <Text>
            <button
              onClick={handleEdit}
              className="text-ui-fg-interactive hover:text-ui-fg-interactive-hover"
              data-testid="edit-payment-button"
            >
              Editar
            </button>
          </Text>
        )}
      </div>
      <div>
        <div className={isOpen ? "block" : "hidden"}>
          {!paidByGiftcard && offeredMethods?.length ? (
            <>
              <RadioGroup
                value={selectedPaymentMethod}
                onChange={(value: string) => setPaymentMethod(value)}
              >
                {offeredMethods.map((paymentMethod) => {
                  return (
                    <div key={paymentMethod.id}>
                      <PaymentContainer
                        paymentInfoMap={paymentInfoMap}
                        paymentProviderId={paymentMethod.id}
                        selectedPaymentOptionId={selectedPaymentMethod}
                      />
                      {/* Aviso transferencia (los datos se muestran al confirmar el pedido) */}
                      {selectedPaymentMethod === paymentMethod.id &&
                        isBankTransfer(paymentMethod.id) && (
                          <div className="ml-8 mt-1 mb-2 p-4 bg-ui-bg-subtle rounded-lg border text-small">
                            <Text className="font-medium">
                              Pago por transferencia
                            </Text>
                            <Text className="text-ui-fg-subtle mt-1">
                              Por seguridad no mostramos los datos bancarios
                              acá. Al aceptar la revisión y realizar el pedido
                              vas a ver el alias y CBU en la página de
                              confirmación.
                            </Text>
                            {bankWhatsappLink && (
                              <a
                                href={bankWhatsappLink}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-x-1.5 mt-2 text-ui-fg-interactive underline"
                                data-testid="bank-whatsapp-link"
                              >
                                <Whatsapp size="16" />
                                Escribinos por WhatsApp
                              </a>
                            )}
                          </div>
                        )}
                      {/* Aviso Mercado Pago */}
                      {selectedPaymentMethod === paymentMethod.id &&
                        isMercadoPagoCheckoutPro(paymentMethod.id) && (
                          <div className="ml-8 mt-1 p-4 bg-ui-bg-subtle rounded-lg border text-small">
                            <Text className="font-medium">
                              Pago con Mercado Pago
                            </Text>
                            <Text className="text-ui-fg-subtle mt-1">
                              Al confirmar serás redirigido a Mercado Pago para
                              pagar con tu cuenta, tarjeta o en cuotas. Después
                              volvés a la tienda para finalizar el pedido.
                            </Text>
                          </div>
                        )}
                    </div>
                  )
                })}
              </RadioGroup>
            </>
          ) : !paidByGiftcard ? (
            <Text className="text-small text-ui-fg-subtle">
              No hay métodos de pago disponibles.
            </Text>
          ) : null}

          {paidByGiftcard && (
            <div className="flex flex-col w-1/3">
              <Text className="txt-medium-plus text-ui-fg-base mb-1">
                Método de pago
              </Text>
              <Text
                className="txt-medium text-ui-fg-subtle"
                data-testid="payment-method-summary"
              >
                Gift card
              </Text>
            </div>
          )}

          <ErrorMessage
            error={error}
            data-testid="payment-method-error-message"
          />

          <Button
            size="large"
            className="mt-6"
            onClick={handleSubmit}
            isLoading={isLoading}
            disabled={
              (!selectedPaymentMethod && !paidByGiftcard) ||
              (pickupPaySelected && !pickupSelected)
            }
            data-testid="submit-payment-button"
          >
            Continuar a revisión
          </Button>
        </div>

        <div className={isOpen ? "hidden" : "block"}>
          {cart && paymentReady && activeSession ? (
            <div className="flex items-start gap-x-1 w-full">
              <div className="flex flex-col w-1/3">
                <Text className="txt-medium-plus text-ui-fg-base mb-1">
                  Método de pago
                </Text>
                <Text
                  className="txt-medium text-ui-fg-subtle"
                  data-testid="payment-method-summary"
                >
                  {paymentInfoMap[activeSession?.provider_id]?.title ||
                    activeSession?.provider_id}
                </Text>
              </div>
              <div className="flex flex-col w-1/3">
                <Text className="txt-medium-plus text-ui-fg-base mb-1">
                  Detalles del pago
                </Text>
                <div
                  className="flex gap-2 txt-medium text-ui-fg-subtle items-center"
                  data-testid="payment-details-summary"
                >
                  <Container className="flex items-center h-7 w-fit p-2 bg-ui-button-neutral-hover">
                    {paymentInfoMap[selectedPaymentMethod]?.icon || (
                      <CreditCard />
                    )}
                  </Container>
                  <Text>Otro paso aparecerá</Text>
                </div>
              </div>
            </div>
          ) : paidByGiftcard ? (
            <div className="flex flex-col w-1/3">
              <Text className="txt-medium-plus text-ui-fg-base mb-1">
                Método de pago
              </Text>
              <Text
                className="txt-medium text-ui-fg-subtle"
                data-testid="payment-method-summary"
              >
                Gift card
              </Text>
            </div>
          ) : null}
        </div>
      </div>
      <Divider className="mt-8" />
    </div>
  )
}

export default Payment
