import MpReturnHandler from "@modules/mp/components/mp-return-handler"

export const metadata = {
  title: "Pago no completado",
}

export default async function MpFailurePage() {
  return (
    <div className="content-container">
      <MpReturnHandler status="failure" />
    </div>
  )
}
