import MpReturnHandler from "@modules/mp/components/mp-return-handler"

export const metadata = {
  title: "Pago pendiente",
}

export default async function MpPendingPage() {
  return (
    <div className="content-container">
      <MpReturnHandler status="pending" />
    </div>
  )
}
