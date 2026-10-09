"use client"

import { Text } from "@modules/common/components/ui"
import CopyButton from "./copy-button"

export type BankAccount = {
  alias: string
  cbu: string
  titular: string
  banco?: string | null
  cuit?: string | null
}

/** Datos bancarios (solo pedido confirmado). Dos columnas: mensaje + datos. */
const BankDetails = ({ bankAccount }: { bankAccount: BankAccount }) => {
  const Row = ({ label, value }: { label: string; value: string }) => (
    <div className="flex items-center gap-x-3">
      <Text className="txt-medium text-ui-fg-subtle w-16 shrink-0">
        {label}
      </Text>
      <Text className="txt-medium-plus text-ui-fg-base">{value}</Text>
      <CopyButton value={value} />
    </div>
  )

  return (
    <div className="mt-6 w-full" data-testid="bank-details">
      <div className="flex items-start gap-x-1 w-full">
        <div className="flex flex-col w-1/3">
          <Text className="txt-medium-plus text-ui-fg-base mb-1">
            Datos para transferencia
          </Text>
          <Text className="text-xsmall text-ui-fg-subtle">
            Envía el comprobante por WhatsApp
          </Text>
        </div>
        <div className="flex flex-col w-2/3">
          <Text className="txt-medium-plus text-ui-fg-base mb-1">
            Detalles de la transferencia
          </Text>
          <div className="flex flex-col gap-y-2 ml-4">
            <Row label="Alias" value={bankAccount.alias} />
            <Row label="CBU" value={bankAccount.cbu} />
            <div className="flex items-center gap-x-3">
              <Text className="txt-medium text-ui-fg-subtle w-16 shrink-0">
                Titular
              </Text>
              <Text className="txt-medium text-ui-fg-subtle">
                {bankAccount.titular}
                {bankAccount.banco ? ` - ${bankAccount.banco}` : ""}
                {bankAccount.cuit ? ` · CUIT ${bankAccount.cuit}` : ""}
              </Text>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default BankDetails
