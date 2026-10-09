import { Cash, CreditCard } from "@medusajs/icons"
import Bank from "@modules/common/icons/bank"
import React from "react"

export const paymentInfoMap: Record<
  string,
  { title: string; icon: React.JSX.Element }
> = {
  // Mercado Pago Checkout Pro (provider propio)
  "pp_mercadopago_pro_checkout-pro": {
    title: "Mercado Pago",
    icon: <CreditCard />,
  },
  // Legacy plugin Brick (desregistrado, se conserva por compatibilidad)
  mercadopago: {
    title: "Tarjeta de crédito/débito",
    icon: <CreditCard />,
  },
  pp_mercadopago_mercadopago: {
    title: "Tarjeta de crédito/débito",
    icon: <CreditCard />,
  },
  // Manual genérico (ya no se ofrece, se conserva por compatibilidad)
  pp_system_default: {
    title: "Pago manual",
    icon: <CreditCard />,
  },
  // Transferencia bancaria (IDs exactos registrados)
  "pp_bank_transfer_bank-transfer": {
    title: "Transferencia bancaria",
    icon: <Bank />,
  },
  pp_bank_transfer_bank_transfer: {
    title: "Transferencia bancaria",
    icon: <Bank />,
  },
  pp_bank_transfer: {
    title: "Transferencia bancaria",
    icon: <Bank />,
  },
  bank_transfer: {
    title: "Transferencia bancaria",
    icon: <Bank />,
  },
  // Pago pendiente (solo backend/admin, no se ofrece en checkout)
  "pp_pending_payment_pending-payment": {
    title: "Pago pendiente - Enviar comprobante",
    icon: <CreditCard />,
  },
  pp_pending_payment_pending_payment: {
    title: "Pago pendiente - Enviar comprobante",
    icon: <CreditCard />,
  },
  pp_pending_payment: {
    title: "Pago pendiente - Enviar comprobante",
    icon: <CreditCard />,
  },
  pending_payment: {
    title: "Pago pendiente - Enviar comprobante",
    icon: <CreditCard />,
  },
  // Efectivo en taller (solo con Retiro)
  "pp_manual_pickup_manual-pickup": {
    title: "Efectivo en taller",
    icon: <Cash />,
  },
  pp_manual_pickup_manual_pickup: {
    title: "Efectivo en taller",
    icon: <Cash />,
  },
  pp_manual_pickup: {
    title: "Efectivo en taller",
    icon: <Cash />,
  },
  manual_pickup: {
    title: "Pago en taller",
    icon: <Cash />,
  },
}

export const isMercadoPago = (providerId?: string) => {
  return (
    providerId?.includes("mercadopago") || providerId === "mercadopago"
  )
}

export const isMercadoPagoCheckoutPro = (providerId?: string) => {
  return !!providerId?.includes("mercadopago_pro")
}

/** Solo el manual genérico (pp_system_default). Los dedicados tienen su propio trato. */
export const isGenericManual = (providerId?: string) => {
  return !!providerId?.startsWith("pp_system_default")
}

export const isManual = (providerId?: string) => {
  if (!providerId) return false
  return (
    providerId.startsWith("pp_system_default") ||
    providerId.includes("bank_transfer") ||
    providerId.includes("pending_payment") ||
    providerId.includes("manual_pickup") ||
    providerId === "manual"
  )
}

export const isBankTransfer = (providerId?: string) => {
  return providerId?.includes("bank_transfer")
}

export const isPendingPayment = (providerId?: string) => {
  return providerId?.includes("pending_payment") || providerId?.includes("pending")
}

export const isManualPickup = (providerId?: string) => {
  return providerId?.includes("manual_pickup")
}

export const noDivisionCurrencies = [
  "krw",
  "jpy",
  "vnd",
  "clp",
  "pyg",
  "xaf",
  "xof",
  "bif",
  "djf",
  "gnf",
  "kmf",
  "mga",
  "rwf",
  "xpf",
  "htg",
  "vuv",
  "xag",
  "xdr",
  "xau",
  "ars",
]
