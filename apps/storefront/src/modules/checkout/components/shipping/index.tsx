"use client"
import { Radio, RadioGroup } from "@headlessui/react"
import { setShippingMethod } from "@lib/data/cart"
import {
  CORREO_PROVINCES,
  CorreoAgency,
  getCorreoAgencies,
  isValidCorreoProvince,
} from "@lib/data/correo"
import { calculatePriceForShippingOption } from "@lib/data/fulfillment"
import { convertToLocale } from "@lib/util/money"
import { CheckCircleSolid, Loader } from "@medusajs/icons"
import { HttpTypes } from "@medusajs/types"
import ErrorMessage from "@modules/checkout/components/error-message"
import Divider from "@modules/common/components/divider"
import MedusaRadio from "@modules/common/components/radio"
import {
  Button,
  clx,
  Heading,
  Input,
  Label,
  Text,
} from "@modules/common/components/ui"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { Fragment, useEffect, useState } from "react"

const PICKUP_OPTION_ON = "__PICKUP_ON"
const PICKUP_OPTION_OFF = "__PICKUP_OFF"

const FALLBACK_PICKUP_ADDRESS =
  "Manuel Carles 3059, Bº Poeta Lugones, X5008 Córdoba"

type ShippingProps = {
  cart: HttpTypes.StoreCart
  availableShippingMethods: HttpTypes.StoreCartShippingOption[] | null
}

function formatAddress(address: HttpTypes.StoreCartAddress) {
  if (!address) {
    return ""
  }

  let ret = ""

  if (address.address_1) {
    ret += ` ${address.address_1}`
  }

  if (address.address_2) {
    ret += `, ${address.address_2}`
  }

  if (address.postal_code) {
    ret += `, ${address.postal_code} ${address.city}`
  }

  if (address.country_code) {
    ret += `, ${address.country_code.toUpperCase()}`
  }

  return ret
}

const Shipping: React.FC<ShippingProps> = ({
  cart,
  availableShippingMethods,
}) => {
  const [isLoading, setIsLoading] = useState(false)
  const [isLoadingPrices, setIsLoadingPrices] = useState(true)

  const [showPickupOptions, setShowPickupOptions] =
    useState<string>(PICKUP_OPTION_OFF)
  const [calculatedPricesMap, setCalculatedPricesMap] = useState<
    Record<string, number>
  >({})
  const [error, setError] = useState<string | null>(null)
  const [shippingMethodId, setShippingMethodId] = useState<string | null>(
    cart.shipping_methods?.at(-1)?.shipping_option_id || null
  )
  const [customerDeliveryProvider, setCustomerDeliveryProvider] =
    useState<string>(
      (cart.metadata as any)?.customer_delivery_provider || "PedidosYa"
    )
  const [customerDeliveryNote, setCustomerDeliveryNote] = useState<string>(
    (cart.metadata as any)?.customer_delivery_note || ""
  )
  const [rangeStatus, setRangeStatus] = useState<
    "idle" | "checking" | "inside" | "outside" | "unknown"
  >("idle")
  const [pickupAddress, setPickupAddress] = useState(FALLBACK_PICKUP_ADDRESS)

  // Punto de retiro editable (Admin → Tienda)
  useEffect(() => {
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
  }, [])
  const initialProvince = (() => {
    const fromMeta = (cart.metadata as any)?.correo_province as
      | string
      | undefined
    if (isValidCorreoProvince(fromMeta)) return fromMeta!.toUpperCase()
    const fromAddress = cart.shipping_address?.province as string | undefined
    if (isValidCorreoProvince(fromAddress)) return fromAddress!.toUpperCase()
    return "X"
  })()
  const [correoProvince, setCorreoProvince] = useState<string>(initialProvince)
  const [agencies, setAgencies] = useState<CorreoAgency[]>([])
  const [isLoadingAgencies, setIsLoadingAgencies] = useState(false)
  const [agenciesMessage, setAgenciesMessage] = useState<string | null>(null)
  const [isMockAgencies, setIsMockAgencies] = useState(false)
  const [correoAgencyCode, setCorreoAgencyCode] = useState<string>(
    (cart.metadata as any)?.correo_agency_code || ""
  )
  const [correoAgencyName, setCorreoAgencyName] = useState<string>(
    (cart.metadata as any)?.correo_agency_name || ""
  )

  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  const isOpen = searchParams.get("step") === "delivery"

  // Card con la dirección del taller (CMS). Se muestra bajo el retiro elegido.
  const pickupCard = (
    <div
      className="mb-2 p-4 bg-ui-bg-subtle rounded-lg border flex flex-col gap-1"
      data-testid="pickup-address-card"
    >
      <Text className="txt-small-plus text-ui-fg-base">
        Retirás en nuestro taller
      </Text>
      <Text className="text-xsmall text-ui-fg-subtle">
        {pickupAddress}. Sin costo. Escribinos por WhatsApp para coordinar día
        y horario.
      </Text>
    </div>
  )

  const isRetiroShipping = (name?: string) =>
    !!name && /retiro|taller/.test(name.toLowerCase())

  const _shippingMethods = availableShippingMethods?.filter(
    (sm) =>
      (
        sm as unknown as {
          service_zone?: {
            fulfillment_set?: {
              type?: string
              location?: { address: HttpTypes.StoreCartAddress }
            }
          }
        }
      ).service_zone?.fulfillment_set?.type !== "pickup"
  )

  const _pickupMethods = availableShippingMethods?.filter(
    (sm) =>
      (
        sm as unknown as {
          service_zone?: {
            fulfillment_set?: {
              type?: string
              location?: { address: HttpTypes.StoreCartAddress }
            }
          }
        }
      ).service_zone?.fulfillment_set?.type === "pickup"
  )

  const hasPickupOptions = !!_pickupMethods?.length

  const isCustomerDeliverySelected = !!_shippingMethods
    ?.find((m) => m.id === shippingMethodId)
    ?.name?.toLowerCase()
    .match(/delivery.*(cuenta|cliente|propio)/)

  const isSucursalSelected = _shippingMethods
    ?.find((m) => m.id === shippingMethodId)
    ?.name?.toLowerCase()
    .includes("sucursal")

  // Primitivas estables para no re-verificar en cada render
  const deliveryStreet = cart.shipping_address?.address_1 || ""
  const deliveryCity = cart.shipping_address?.city || ""
  const deliveryZip = cart.shipping_address?.postal_code || ""

  useEffect(() => {
    // Verificar si la dirección está dentro del anillo para delivery propio
    if (!isCustomerDeliverySelected) {
      setRangeStatus("idle")
      return
    }
    if (!deliveryStreet) {
      setRangeStatus("unknown")
      return
    }
    let cancelled = false
    setRangeStatus("checking")
    // Fetch directo (patrón bank-accounts): el endpoint es público con publishable key
    const params = new URLSearchParams({ address_1: deliveryStreet })
    if (deliveryCity) params.set("city", deliveryCity)
    if (deliveryZip) params.set("postal_code", deliveryZip)
    const backendUrl =
      process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || "http://localhost:9000"
    fetch(`${backendUrl}/store/delivery-range?${params.toString()}`, {
      headers: {
        "x-publishable-api-key":
          process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || "",
      },
    })
      .then((r) => r.json())
      .then((d) => {
        if (cancelled) return
        setRangeStatus(
          d.inside === null || d.inside === undefined
            ? "unknown"
            : d.inside
            ? "inside"
            : "outside"
        )
      })
      .catch(() => {
        if (!cancelled) setRangeStatus("unknown")
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCustomerDeliverySelected, deliveryStreet, deliveryCity, deliveryZip])

  useEffect(() => {
    // Persist customer delivery choice to cart metadata when relevant
    if (
      isCustomerDeliverySelected &&
      (customerDeliveryProvider || customerDeliveryNote)
    ) {
      // fire-and-forget, no await to avoid blocking UI
      import("@lib/config").then(({ sdk }) => {
        sdk.client
          .fetch(`/store/carts/${cart.id}`, {
            method: "POST",
            headers: {
              "x-publishable-api-key":
                process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || "",
            },
            body: {
              metadata: {
                customer_delivery_provider: customerDeliveryProvider,
                customer_delivery_note: customerDeliveryNote,
              },
            },
          })
          .catch(() => {})
      })
    }
  }, [
    customerDeliveryProvider,
    customerDeliveryNote,
    isCustomerDeliverySelected,
    cart.id,
  ])

  useEffect(() => {
    // Cargar sucursales cuando se selecciona envío a sucursal o cambia la provincia
    if (!isSucursalSelected) return
    let cancelled = false
    setIsLoadingAgencies(true)
    setAgenciesMessage(null)
    getCorreoAgencies(correoProvince)
      .then(({ agencies, mock, message }) => {
        if (cancelled) return
        setAgencies(agencies)
        setIsMockAgencies(mock === true)
        if (!agencies.length && message) setAgenciesMessage(message)
        // Si la sucursal guardada ya no está en la lista (modo live), resetearla.
        // En modo mock el código es manual y se conserva.
        if (
          !mock &&
          correoAgencyCode &&
          !agencies.some((a) => a.code === correoAgencyCode)
        ) {
          setCorreoAgencyCode("")
          setCorreoAgencyName("")
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAgencies([])
          setAgenciesMessage(
            "No se pudieron cargar las sucursales. Probá de nuevo."
          )
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingAgencies(false)
      })
    return () => {
      cancelled = true
    }
  }, [isSucursalSelected, correoProvince])

  useEffect(() => {
    // Persistir sucursal elegida en metadata del cart
    if (isSucursalSelected && correoAgencyCode) {
      import("@lib/config").then(({ sdk }) => {
        sdk.client
          .fetch(`/store/carts/${cart.id}`, {
            method: "POST",
            headers: {
              "x-publishable-api-key":
                process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || "",
            },
            body: {
              metadata: {
                correo_agency_code: correoAgencyCode,
                correo_agency_name: correoAgencyName,
                correo_province: correoProvince,
              },
            },
          })
          .catch(() => {})
      })
    }
  }, [
    correoAgencyCode,
    correoAgencyName,
    correoProvince,
    isSucursalSelected,
    cart.id,
  ])

  useEffect(() => {
    setIsLoadingPrices(true)

    if (_shippingMethods?.length) {
      const promises = _shippingMethods
        .filter((sm) => sm.price_type === "calculated")
        .map((sm) => calculatePriceForShippingOption(sm.id, cart.id))

      if (promises.length) {
        Promise.allSettled(promises).then((res) => {
          const pricesMap: Record<string, number> = {}
          res
            .filter((r) => r.status === "fulfilled")
            .forEach((p) => {
              if (p.value?.id) {
                pricesMap[p.value.id] = p.value.amount ?? 0
              }
            })

          setCalculatedPricesMap(pricesMap)
          setIsLoadingPrices(false)
        })
      }
    }

    if (_pickupMethods?.find((m) => m.id === shippingMethodId)) {
      setShowPickupOptions(PICKUP_OPTION_ON)
    }
  }, [availableShippingMethods])

  const handleEdit = () => {
    router.push(pathname + "?step=delivery", { scroll: false })
  }

  const handleSubmit = () => {
    if (isSucursalSelected && !correoAgencyCode) {
      setError(
        "Elegí la sucursal de Correo Argentino donde querés recibir tu pedido."
      )
      return
    }
    router.push(pathname + "?step=payment", { scroll: false })
  }

  const handleSetShippingMethod = async (
    id: string,
    variant: "shipping" | "pickup"
  ) => {
    setError(null)

    if (variant === "pickup") {
      setShowPickupOptions(PICKUP_OPTION_ON)
    } else {
      setShowPickupOptions(PICKUP_OPTION_OFF)
    }

    let currentId: string | null = null
    setIsLoading(true)
    setShippingMethodId((prev) => {
      currentId = prev
      return id
    })

    await setShippingMethod({ cartId: cart.id, shippingMethodId: id })
      .catch((err) => {
        setShippingMethodId(currentId)

        setError(err.message)
      })
      .finally(() => {
        setIsLoading(false)
      })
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
                !isOpen && cart.shipping_methods?.length === 0,
            }
          )}
        >
          Entrega
          {!isOpen && (cart.shipping_methods?.length ?? 0) > 0 && (
            <CheckCircleSolid />
          )}
        </Heading>
        {!isOpen &&
          cart?.shipping_address &&
          cart?.billing_address &&
          cart?.email && (
            <Text>
              <button
                onClick={handleEdit}
                className="text-ui-fg-interactive hover:text-ui-fg-interactive-hover"
                data-testid="edit-delivery-button"
              >
                Editar
              </button>
            </Text>
          )}
      </div>
      {isOpen ? (
        <>
          <div className="grid">
            <div className="flex flex-col">
              <span className="font-medium txt-medium text-ui-fg-base">
                Método de envío
              </span>
              <span className="mb-4 text-ui-fg-muted txt-medium">
                ¿Cómo querés que entreguemos tu pedido?
              </span>
            </div>
            <div data-testid="delivery-options-container">
              <div className="pb-8 md:pt-0 pt-2">
                {hasPickupOptions && (
                  <RadioGroup
                    value={showPickupOptions}
                    onChange={(_value) => {
                      const id = _pickupMethods.find(
                        (option) => !option.insufficient_inventory
                      )?.id

                      if (id) {
                        handleSetShippingMethod(id, "pickup")
                      }
                    }}
                  >
                    <Radio
                      value={PICKUP_OPTION_ON}
                      data-testid="delivery-option-radio"
                      className={clx(
                        "flex items-center justify-between text-small-regular cursor-pointer py-4 border rounded-rounded px-8 mb-2 hover:shadow-borders-interactive-with-active",
                        {
                          "border-ui-border-interactive":
                            showPickupOptions === PICKUP_OPTION_ON,
                        }
                      )}
                    >
                      <div className="flex items-center gap-x-4">
                        <MedusaRadio
                          checked={showPickupOptions === PICKUP_OPTION_ON}
                        />
                        <span className="text-base-regular">
                          Retirar mi pedido
                        </span>
                      </div>
                      <span className="justify-self-end text-ui-fg-base">
                        -
                      </span>
                    </Radio>
                  </RadioGroup>
                )}
                <RadioGroup
                  value={shippingMethodId}
                  onChange={(v) => {
                    if (v) {
                      return handleSetShippingMethod(v, "shipping")
                    }
                  }}
                >
                  {_shippingMethods?.map((option) => {
                    const isDisabled =
                      option.price_type === "calculated" &&
                      !isLoadingPrices &&
                      typeof calculatedPricesMap[option.id] !== "number"
                    const isSelected = option.id === shippingMethodId
                    const isCustomerDelivery =
                      isSelected && !!isCustomerDeliverySelected
                    const isRetiro =
                      isSelected && isRetiroShipping(option.name)

                    return (
                      <Fragment key={option.id}>
                      <Radio
                        value={option.id}
                        data-testid="delivery-option-radio"
                        disabled={isDisabled}
                        className={clx(
                          "flex items-center justify-between text-small-regular cursor-pointer py-4 border rounded-rounded px-8 mb-2 hover:shadow-borders-interactive-with-active",
                          {
                            "border-ui-border-interactive":
                              option.id === shippingMethodId,
                            "hover:shadow-brders-none cursor-not-allowed":
                              isDisabled,
                          }
                        )}
                      >
                        <div className="flex items-center gap-x-4">
                          <MedusaRadio
                            checked={option.id === shippingMethodId}
                          />
                          <span className="text-base-regular">
                            {option.name}
                          </span>
                        </div>
                        <span className="justify-self-end text-ui-fg-base">
                          {option.price_type === "flat" ? (
                            convertToLocale({
                              amount: option.amount!,
                              currency_code: cart?.currency_code,
                            })
                          ) : calculatedPricesMap[option.id] ? (
                            convertToLocale({
                              amount: calculatedPricesMap[option.id],
                              currency_code: cart?.currency_code,
                            })
                          ) : isLoadingPrices ? (
                            <Loader />
                          ) : (
                            "-"
                          )}
                        </span>
                      </Radio>
                      {isCustomerDelivery && (
                        <div
                          className="mb-2 p-4 bg-ui-bg-subtle rounded-lg border flex flex-col gap-3"
                          data-testid="customer-delivery-card"
                        >
                          <Label>¿Qué servicio vas a usar?</Label>
                          <select
                            className="w-full border rounded-md h-9 px-3 bg-white"
                            value={customerDeliveryProvider}
                            onChange={(e) =>
                              setCustomerDeliveryProvider(e.target.value)
                            }
                          >
                            <option value="PedidosYa">PedidosYa</option>
                            <option value="Uber">Uber</option>
                            <option value="Cabify">Cabify</option>
                            <option value="Otro">Otro</option>
                          </select>
                          <Label>Nota para el delivery (opcional)</Label>
                          <Input
                            placeholder="Ej: Llamar al 351... al llegar, depto 2B"
                            value={customerDeliveryNote}
                            onChange={(e) =>
                              setCustomerDeliveryNote(e.target.value)
                            }
                          />
                          <Text className="text-xsmall text-ui-fg-subtle">
                            Coordiná tu delivery y avisanos por WhatsApp.
                          </Text>
                          {rangeStatus === "checking" && (
                            <div
                              className="flex items-center gap-2 text-xsmall text-ui-fg-subtle"
                              data-testid="delivery-range-checking"
                            >
                              <Loader /> Verificando cobertura en tu zona…
                            </div>
                          )}
                          {rangeStatus === "inside" && (
                            <Text
                              className="text-xsmall font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md px-2 py-1 w-fit"
                              data-testid="delivery-range-inside"
                            >
                              Estás dentro del anillo: PedidosYa/Uber llegan sin
                              problema.
                            </Text>
                          )}
                          {rangeStatus === "outside" && (
                            <Text
                              className="text-xsmall font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-2 py-1 w-fit"
                              data-testid="delivery-range-outside"
                            >
                              Parece fuera del anillo de Circunvalación: te
                              recomendamos Correo a domicilio o sucursal. Igual
                              podés continuar con tu delivery.
                            </Text>
                          )}
                        </div>
                      )}
                      {isRetiro && pickupCard}
                      </Fragment>
                    )
                  })}
                </RadioGroup>
                {isSucursalSelected && (
                  <div className="mt-4 p-4 bg-ui-bg-subtle rounded-lg border flex flex-col gap-3">
                    <Label>¿A qué sucursal lo enviamos?</Label>
                    <select
                      className="w-full border rounded-md h-9 px-3 bg-white"
                      value={correoProvince}
                      onChange={(e) => setCorreoProvince(e.target.value)}
                    >
                      {CORREO_PROVINCES.map((p) => (
                        <option key={p.code} value={p.code}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                    {isLoadingAgencies ? (
                      <div className="flex items-center gap-2 text-small text-ui-fg-subtle">
                        <Loader /> Cargando sucursales…
                      </div>
                    ) : agencies.length ? (
                      <>
                        <Label>Sucursal</Label>
                        <select
                          className="w-full border rounded-md h-9 px-3 bg-white"
                          value={correoAgencyCode}
                          onChange={(e) => {
                            const code = e.target.value
                            setCorreoAgencyCode(code)
                            setCorreoAgencyName(
                              agencies.find((a) => a.code === code)?.name || ""
                            )
                          }}
                        >
                          <option value="">Elegí una sucursal…</option>
                          {agencies.map((a) => (
                            <option key={a.code} value={a.code}>
                              {a.name} —{" "}
                              {[a.address, a.city].filter(Boolean).join(", ")}
                            </option>
                          ))}
                        </select>
                      </>
                    ) : isMockAgencies ? (
                      <>
                        <Text className="text-xsmall font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-2 py-1 w-fit">
                          Modo prueba — sin credenciales de Correo
                        </Text>
                        <Label>Código de sucursal (prueba)</Label>
                        <Input
                          placeholder="Ej: XCOD1"
                          value={correoAgencyCode}
                          onChange={(e) => {
                            setCorreoAgencyCode(
                              e.target.value.trim().toUpperCase()
                            )
                            setCorreoAgencyName("")
                          }}
                        />
                      </>
                    ) : (
                      <Text className="text-small text-ui-fg-subtle">
                        {agenciesMessage ||
                          "No hay sucursales disponibles para esta provincia por ahora."}
                      </Text>
                    )}
                    {correoAgencyCode && (
                      <Text className="text-xsmall text-ui-fg-subtle">
                        Retirás en {correoAgencyName || correoAgencyCode}
                        {correoAgencyName ? ` (${correoAgencyCode})` : ""}. Te
                        avisamos por WhatsApp cuando el pedido esté en camino.
                      </Text>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {showPickupOptions === PICKUP_OPTION_ON && (
            <div className="grid">
              <div className="flex flex-col">
                <span className="font-medium txt-medium text-ui-fg-base">
                  Tienda
                </span>
                <span className="mb-4 text-ui-fg-muted txt-medium">
                  Elegí una tienda cerca tuyo
                </span>
              </div>
              <div data-testid="delivery-options-container">
                <div className="pb-8 md:pt-0 pt-2">
                  <RadioGroup
                    value={shippingMethodId}
                    onChange={(v) => {
                      if (v) {
                        return handleSetShippingMethod(v, "pickup")
                      }
                    }}
                  >
                    {_pickupMethods?.map((option) => {
                      return (
                        <Fragment key={option.id}>
                        <Radio
                          value={option.id}
                          disabled={option.insufficient_inventory}
                          data-testid="delivery-option-radio"
                          className={clx(
                            "flex items-center justify-between text-small-regular cursor-pointer py-4 border rounded-rounded px-8 mb-2 hover:shadow-borders-interactive-with-active",
                            {
                              "border-ui-border-interactive":
                                option.id === shippingMethodId,
                              "hover:shadow-brders-none cursor-not-allowed":
                                option.insufficient_inventory,
                            }
                          )}
                        >
                          <div className="flex items-start gap-x-4">
                            <MedusaRadio
                              checked={option.id === shippingMethodId}
                            />
                            <div className="flex flex-col">
                              <span className="text-base-regular">
                                {option.name}
                              </span>
                              <span className="text-base-regular text-ui-fg-muted">
                                {formatAddress(
                                  (
                                    option as unknown as {
                                      service_zone?: {
                                        fulfillment_set?: {
                                          location?: {
                                            address: HttpTypes.StoreCartAddress
                                          }
                                        }
                                      }
                                    }
                                  ).service_zone?.fulfillment_set?.location
                                    ?.address as HttpTypes.StoreCartAddress
                                )}
                              </span>
                            </div>
                          </div>
                          <span className="justify-self-end text-ui-fg-base">
                            {convertToLocale({
                              amount: option.amount!,
                              currency_code: cart?.currency_code,
                            })}
                          </span>
                        </Radio>
                        {option.id === shippingMethodId && pickupCard}
                        </Fragment>
                      )
                    })}
                  </RadioGroup>
                </div>
              </div>
            </div>
          )}

          <div>
            <ErrorMessage
              error={error}
              data-testid="delivery-option-error-message"
            />
            <Button
              size="large"
              className="mt"
              onClick={handleSubmit}
              isLoading={isLoading}
              disabled={
                !cart.shipping_methods?.[0] ||
                (!!isSucursalSelected && !correoAgencyCode)
              }
              data-testid="submit-delivery-option-button"
            >
              Continuar al pago
            </Button>
          </div>
        </>
      ) : (
        <div>
          <div className="text-small-regular">
            {cart && (cart.shipping_methods?.length ?? 0) > 0 && (
              <div className="flex flex-col w-1/3">
                <Text className="txt-medium-plus text-ui-fg-base mb-1">
                  Método
                </Text>
                <Text className="txt-medium text-ui-fg-subtle">
                  {cart.shipping_methods!.at(-1)!.name}{" "}
                  {convertToLocale({
                    amount: cart.shipping_methods!.at(-1)!.amount!,
                    currency_code: cart?.currency_code,
                  })}
                </Text>
                {((cart.metadata as any)?.correo_agency_name ||
                  (cart.metadata as any)?.correo_agency_code) && (
                  <Text className="txt-medium text-ui-fg-subtle">
                    Sucursal: {(cart.metadata as any)?.correo_agency_name}{" "}
                    {(cart.metadata as any)?.correo_agency_code
                      ? `(${(cart.metadata as any)?.correo_agency_code})`
                      : ""}
                  </Text>
                )}
              </div>
            )}
          </div>
        </div>
      )}
      <Divider className="mt-8" />
    </div>
  )
}

export default Shipping
