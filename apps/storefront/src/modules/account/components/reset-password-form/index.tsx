"use client"

import { Button, Heading, Input, Label, Text } from "@modules/common/components/ui"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import ErrorMessage from "@modules/checkout/components/error-message"
import { useState } from "react"

/** Define una nueva contraseña con el token recibido por email. */
export default function ResetPasswordForm({
  token,
  email,
}: {
  token?: string
  email?: string
}) {
  const [password, setPassword] = useState("")
  const [done, setDone] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async () => {
    if (!token) {
      setError("Falta el token. Pedí un nuevo link desde Ingresar.")
      return
    }
    if (password.length < 8) {
      setError("La contraseña debe tener al menos 8 caracteres.")
      return
    }
    setLoading(true)
    setError(null)
    try {
      const { sdk } = await import("@lib/config")
      await sdk.auth.updateProvider(
        "customer",
        "emailpass",
        { password },
        token
      )
      setDone(true)
    } catch (e: any) {
      setError(e?.message || "No se pudo actualizar. Pedí un nuevo link.")
    } finally {
      setLoading(false)
    }
  }

  if (done) {
    return (
      <div className="flex flex-col gap-4 py-10 max-w-md mx-auto">
        <Heading level="h1" className="text-3xl">
          ¡Listo!
        </Heading>
        <Text>Tu contraseña fue actualizada. Ya podés ingresar{email ? ` como ${email}` : ""}.</Text>
        <LocalizedClientLink href="/account">
          <Button size="large">Ir a mi cuenta</Button>
        </LocalizedClientLink>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4 py-10 max-w-md mx-auto">
      <Heading level="h1" className="text-3xl">
        Nueva contraseña
      </Heading>
      <div>
        <Label>Nueva contraseña</Label>
        <Input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Mínimo 8 caracteres"
        />
      </div>
      <ErrorMessage error={error} />
      <Button size="large" onClick={submit} isLoading={loading}>
        Guardar contraseña
      </Button>
    </div>
  )
}
