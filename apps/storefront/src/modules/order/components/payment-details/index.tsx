import { Container, Heading, Text } from "@modules/common/components/ui"

import { sdk } from "@lib/config"
import { paymentInfoMap } from "@lib/constants"
import Divider from "@modules/common/components/divider"
import { convertToLocale } from "@lib/util/money"
import { HttpTypes } from "@medusajs/types"
import BankDetails, { BankAccount } from "./bank-details"

type PaymentDetailsProps = {
  order: HttpTypes.StoreOrder
}

const PaymentDetails = async ({ order }: PaymentDetailsProps) => {
  const payment = order.payment_collections?.[0].payments?.[0]
  const isBankTransfer = (payment?.provider_id || "").includes("bank_transfer")
  // "pagado el" solo si el pago fue aceptado (tarjeta automática o captura manual en admin)
  const isPaid = !!payment?.captured_at

  let bankAccount = null
  if (isBankTransfer) {
    try {
      const { bank_accounts } = await sdk.client.fetch<{
        bank_accounts: BankAccount[]
      }>("/store/bank-accounts", {
        next: { revalidate: 300 },
        cache: "force-cache",
      })
      bankAccount = bank_accounts?.[0] || null
    } catch {}
  }

  return (
    <div>
      <Heading level="h2" className="flex flex-row text-3xl-regular my-6">
        Pago
      </Heading>
      <div>
        {payment && (
          <>
            <div className="flex items-start gap-x-1 w-full">
              <div className="flex flex-col w-1/3">
                <Text className="txt-medium-plus text-ui-fg-base mb-1">
                  Metodo de pago
                </Text>
                <Text
                  className="txt-medium text-ui-fg-subtle"
                  data-testid="payment-method"
                >
                  {paymentInfoMap[payment.provider_id]?.title ||
                    payment.provider_id}
                </Text>
              </div>
              <div className="flex flex-col w-2/3">
                <Text className="txt-medium-plus text-ui-fg-base mb-1">
                  Detalles del pago
                </Text>
                <div className="flex gap-2 txt-medium text-ui-fg-subtle items-center">
                  <Container className="flex items-center h-7 w-fit p-2 bg-ui-button-neutral-hover">
                    {paymentInfoMap[payment.provider_id]?.icon}
                  </Container>
                  <Text data-testid="payment-amount">
                    {`${convertToLocale({
                      amount: payment.amount,
                      currency_code: order.currency_code,
                    })} ${
                      isPaid
                        ? `pagado el ${new Date(
                            payment.created_at ?? ""
                          ).toLocaleString("es-AR")}`
                        : ""
                    }`}
                  </Text>
                  <span
                    data-testid="payment-status"
                    className={
                      isPaid
                        ? "inline-flex items-center gap-x-1.5 rounded-md border border-ui-tag-green-border bg-ui-tag-green-bg px-2 py-0.5 txt-xsmall-plus text-ui-tag-green-text"
                        : "inline-flex items-center gap-x-1.5 rounded-md border border-ui-tag-orange-border bg-ui-tag-orange-bg px-2 py-0.5 txt-xsmall-plus text-ui-tag-orange-text"
                    }
                  >
                    <span
                      aria-hidden="true"
                      className={
                        isPaid
                          ? "w-2 h-2 rounded-sm bg-ui-tag-green-icon"
                          : "w-2 h-2 rounded-sm bg-ui-tag-orange-icon"
                      }
                    />
                    {isPaid ? "Pagado" : "Pago pendiente"}
                  </span>
                </div>
              </div>
            </div>
            {isBankTransfer && bankAccount && (
              <BankDetails bankAccount={bankAccount} />
            )}
          </>
        )}
      </div>

      <Divider className="mt-8" />
    </div>
  )
}

export default PaymentDetails
