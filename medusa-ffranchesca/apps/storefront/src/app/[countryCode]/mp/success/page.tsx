import MpReturnHandler from "@modules/mp/components/mp-return-handler"

export const metadata = {
  title: "Pago aprobado",
}

export default async function MpSuccessPage(props: {
  searchParams: Promise<{ cart_id?: string }>
}) {
  const searchParams = await props.searchParams
  return (
    <div className="content-container">
      <MpReturnHandler status="success" cartId={searchParams.cart_id} />
    </div>
  )
}
