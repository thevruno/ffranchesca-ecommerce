import ResetPasswordForm from "@modules/account/components/reset-password-form"

export const metadata = {
  title: "Restablecer contraseña",
}

export default async function ResetPasswordPage(props: {
  searchParams: Promise<{ token?: string; email?: string }>
}) {
  const searchParams = await props.searchParams
  return (
    <div className="content-container" data-testid="reset-password-page">
      <ResetPasswordForm token={searchParams.token} email={searchParams.email} />
    </div>
  )
}
