import { defineRouteConfig } from "@medusajs/admin-sdk"
import {
  BuildingStorefront,
  CreditCard,
  EnvelopeSolid,
  MapPin,
  PhotoSolid,
} from "@medusajs/icons"
import {
  Button,
  Container,
  Heading,
  Input,
  Label,
  Switch,
  Text,
  toast,
} from "@medusajs/ui"
import { useEffect, useState } from "react"
import {
  prepareLogo,
  type BackgroundKind,
  type PreparedLogo,
} from "../../lib/image-prep"

/** Altura del logo en el mock del header según preset (mock h-16 como el real). */
const HEADER_PREVIEW_HEIGHT: Record<string, string> = {
  small: "h-8",
  medium: "h-10",
  large: "h-14",
}
/** Altura en el mock del footer (un nivel más grande). */
const FOOTER_PREVIEW_HEIGHT: Record<string, string> = {
  small: "h-10",
  medium: "h-12",
  large: "h-16",
}

const BACKGROUND_NOTE: Record<BackgroundKind, string> = {
  flat: "Fondo plano detectado y removido.",
  transparent: "Ya trae transparencia: solo se recortaron márgenes.",
  complex: "Fondo no plano: no se pudo remover. Subí un PNG con fondo transparente.",
}

type BankAccount = {
  id: string
  alias: string
  cbu: string
  titular: string
  banco?: string | null
  cuit?: string | null
  whatsapp?: string | null
  is_active: boolean
}

/** Datos de la tienda: bancarios, punto de retiro y remitente de emails. */
const StorePage = () => {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState<string | null>(null)

  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([])
  const bank = bankAccounts[0] || null
  const [bankData, setBankData] = useState({
    alias: "",
    cbu: "",
    titular: "",
    banco: "",
    cuit: "",
    whatsapp: "3516318939",
    is_active: true,
  })

  const [pickupAddress, setPickupAddress] = useState("")

  const [emailForm, setEmailForm] = useState({
    from_name: "",
    from_email: "",
    reply_to: "",
  })

  const [brandForm, setBrandForm] = useState({
    store_name: "",
    logo_url: "",
    logo_size: "medium",
  })
  const [prepping, setPrepping] = useState(false)
  const [prepFile, setPrepFile] = useState<File | null>(null)
  const [prepOriginal, setPrepOriginal] = useState<string | null>(null)
  const [prepResult, setPrepResult] = useState<PreparedLogo | null>(null)

  const fetchBankAccounts = async () => {
    try {
      const res = await fetch("/admin/bank-accounts", {
        credentials: "include",
      })
      const data = await res.json()
      setBankAccounts(data.bank_accounts || [])
    } catch {
      // ignore
    }
  }

  const fetchStoreInfo = async () => {
    try {
      const res = await fetch("/admin/store-info", { credentials: "include" })
      const data = await res.json()
      if (data.store_info?.pickup_address) {
        setPickupAddress(data.store_info.pickup_address)
      }
    } catch {
      // ignore
    }
  }

  const fetchEmailSettings = async () => {
    try {
      const res = await fetch("/admin/email-settings", {
        credentials: "include",
      })
      const data = await res.json()
      const s = data.email_settings || {}
      setEmailForm({
        from_name: s.from_name || "",
        from_email: s.from_email || "",
        reply_to: s.reply_to || "",
      })
    } catch {
      // ignore
    }
  }

  const fetchBrandSettings = async () => {
    try {
      const res = await fetch("/admin/brand-settings", {
        credentials: "include",
      })
      const data = await res.json()
      const s = data.brand_settings || {}
      setBrandForm({
        store_name: s.store_name || "",
        logo_url: s.logo_url || "",
        logo_size: s.logo_size || "medium",
      })
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    Promise.all([
      fetchBankAccounts(),
      fetchStoreInfo(),
      fetchEmailSettings(),
      fetchBrandSettings(),
    ])
      .catch(() => toast.error("No se pudieron cargar los datos"))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (bank) {
      setBankData({
        alias: bank.alias || "",
        cbu: bank.cbu || "",
        titular: bank.titular || "",
        banco: bank.banco || "",
        cuit: bank.cuit || "",
        whatsapp: bank.whatsapp || "3516318939",
        is_active: bank.is_active,
      })
    }
  }, [bank])

  const handleBankSave = async () => {
    setSaving("bank")
    try {
      const payload = {
        alias: bankData.alias,
        cbu: bankData.cbu,
        titular: bankData.titular,
        banco: bankData.banco || null,
        cuit: bankData.cuit || null,
        whatsapp: bankData.whatsapp || "3516318939",
        is_active: bankData.is_active,
      }
      if (bank) {
        await fetch(`/admin/bank-accounts/${bank.id}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(payload),
        })
        toast.success("Datos bancarios actualizados")
      } else {
        await fetch("/admin/bank-accounts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(payload),
        })
        toast.success("Datos bancarios creados")
      }
      await fetchBankAccounts()
    } catch {
      toast.error("Error guardando datos bancarios")
    } finally {
      setSaving(null)
    }
  }

  const handlePickupSave = async () => {
    if (pickupAddress.trim().length < 5) {
      toast.error("La dirección es muy corta")
      return
    }
    setSaving("pickup")
    try {
      const res = await fetch("/admin/store-info", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ pickup_address: pickupAddress.trim() }),
      })
      if (!res.ok) throw new Error("Error al guardar")
      toast.success("Punto de retiro actualizado")
    } catch {
      toast.error("Error guardando punto de retiro")
    } finally {
      setSaving(null)
    }
  }

  const handleEmailSave = async () => {
    setSaving("email")
    try {
      const res = await fetch("/admin/email-settings", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          from_name: emailForm.from_name.trim(),
          from_email: emailForm.from_email.trim(),
          reply_to: emailForm.reply_to.trim() || null,
        }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error((err as any)?.message || "Error al guardar")
      }
      toast.success("Remitente actualizado")
    } catch (e: any) {
      toast.error(e?.message || "Error al guardar")
    } finally {
      setSaving(null)
    }
  }

  /** Paso 1-2: elegir archivo → procesado automático + preview. */
  const handleLogoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const originalUrl = URL.createObjectURL(file)
    setPrepFile(file)
    setPrepOriginal(originalUrl)
    setPrepResult(null)
    setPrepping(true)
    try {
      const result = await prepareLogo(file)
      setPrepResult(result)
      if (result.background === "complex") {
        toast.warning("Fondo no plano: se guarda el original sin procesar")
      }
    } catch {
      toast.error("No se pudo procesar la imagen")
      setPrepOriginal(null)
    } finally {
      setPrepping(false)
    }
    e.target.value = ""
  }

  /** Paso 3: subir el PNG procesado y guardar la marca. */
  const handleBrandSave = async () => {
    if (brandForm.store_name.trim().length < 2) {
      toast.error("El nombre es muy corto")
      return
    }
    setSaving("brand")
    try {
      let logoUrl = brandForm.logo_url.trim() || null
      // Nuevo archivo elegido: procesado si se pudo, original si el fondo
      // no es plano (con aviso previo).
      const uploadFile =
        prepResult && prepResult.background !== "complex"
          ? new File([prepResult.blob], "logo.png", { type: "image/png" })
          : prepResult?.background === "complex"
          ? prepFile
          : null
      if (uploadFile) {
        const formData = new FormData()
        formData.append("files", uploadFile)
        const res = await fetch("/admin/uploads", {
          method: "POST",
          credentials: "include",
          body: formData,
        })
        const data = await res.json()
        const url = data.files?.[0]?.url
        if (!url) throw new Error("Sin URL en la respuesta")
        logoUrl = url
      }
      const res = await fetch("/admin/brand-settings", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          store_name: brandForm.store_name.trim(),
          logo_url: logoUrl,
          logo_size: brandForm.logo_size,
        }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error((err as any)?.message || "Error al guardar")
      }
      toast.success("Marca actualizada")
      setPrepFile(null)
      setPrepOriginal(null)
      setPrepResult(null)
      await fetchBrandSettings()
    } catch (e: any) {
      toast.error(e?.message || "Error al guardar")
    } finally {
      setSaving(null)
    }
  }

  if (loading) {
    return (
      <Container className="p-0">
        <div className="px-6 py-4">
          <Text>Cargando…</Text>
        </div>
      </Container>
    )
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      <Heading level="h1">Tienda</Heading>
      <Text className="text-ui-fg-subtle">
        Datos del negocio: marca, cuenta bancaria, punto de retiro y remitente
        de emails. Se reflejan en el storefront al recargar, sin deploy.
      </Text>

      {/* MARCA */}
      <Container className="p-0">
        <div className="flex items-center gap-2 px-6 py-4 border-b">
          <PhotoSolid />
          <Heading level="h2">Marca</Heading>
          <Text className="text-ui-fg-subtle text-small">
            (nombre y logo del header y footer)
          </Text>
        </div>
        <div className="px-6 py-4 flex flex-col gap-4">
          <div>
            <Label>Nombre de la tienda</Label>
            <Input
              value={brandForm.store_name}
              onChange={(e) =>
                setBrandForm({ ...brandForm, store_name: e.target.value })
              }
              placeholder="FFRANCHESCA"
            />
          </div>
          <div>
            <Label>Tamaño del logo</Label>
            <div className="flex gap-2 mt-2">
              {(
                [
                  ["small", "Chico"],
                  ["medium", "Medio"],
                  ["large", "Grande"],
                ] as const
              ).map(([value, label]) => (
                <Button
                  key={value}
                  variant={
                    brandForm.logo_size === value ? "primary" : "secondary"
                  }
                  onClick={() =>
                    setBrandForm((p) => ({ ...p, logo_size: value }))
                  }
                >
                  {label}
                </Button>
              ))}
            </div>
          </div>
          <div>
            <Label>Logo</Label>
            {/* Vista previa: resultado procesado > logo actual > texto */}
            <div className="mt-2 border rounded-md overflow-hidden">
              <div className="h-16 flex items-center justify-center border-b bg-white">
                {prepResult?.dataUrl || brandForm.logo_url ? (
                  <img
                    src={prepResult?.dataUrl || brandForm.logo_url}
                    alt="Vista previa en header"
                    className={`w-auto ${
                      HEADER_PREVIEW_HEIGHT[brandForm.logo_size] || "h-10"
                    }`}
                  />
                ) : (
                  <span className="txt-compact-xlarge-plus uppercase">
                    {brandForm.store_name || "FFRANCHESCA"}
                  </span>
                )}
              </div>
              <div className="px-4 py-3 bg-ui-bg-subtle flex items-center justify-center">
                {prepResult?.dataUrl || brandForm.logo_url ? (
                  <img
                    src={prepResult?.dataUrl || brandForm.logo_url}
                    alt="Vista previa en footer"
                    className={`w-auto ${
                      FOOTER_PREVIEW_HEIGHT[brandForm.logo_size] || "h-12"
                    }`}
                  />
                ) : (
                  <span className="txt-compact-xlarge-plus uppercase text-ui-fg-subtle">
                    {brandForm.store_name || "FFRANCHESCA"}
                  </span>
                )}
              </div>
            </div>
            {prepping && (
              <Text className="text-xsmall mt-1">Procesando imagen…</Text>
            )}
            {prepResult && (
              <Text className="text-xsmall mt-1 text-ui-fg-subtle">
                {BACKGROUND_NOTE[prepResult.background]} Final:{" "}
                {prepResult.width}×{prepResult.height}px.
              </Text>
            )}
            {prepOriginal && prepResult && (
              <div className="flex items-center gap-4 mt-2">
                <div className="text-center">
                  <img
                    src={prepOriginal}
                    alt="Original"
                    className="h-10 w-auto border rounded-md"
                  />
                  <Text className="text-xsmall text-ui-fg-subtle">
                    Original
                  </Text>
                </div>
                <Text className="text-ui-fg-subtle">→</Text>
                <div className="text-center">
                  <img
                    src={prepResult.dataUrl}
                    alt="Procesado"
                    className="h-10 w-auto border rounded-md bg-white"
                  />
                  <Text className="text-xsmall text-ui-fg-subtle">
                    Procesado
                  </Text>
                </div>
              </div>
            )}
            {!prepResult && !brandForm.logo_url && (
              <Text className="text-small text-ui-fg-subtle mt-1">
                Sin logo: se muestra el nombre en texto.
              </Text>
            )}
            <div className="flex items-center gap-2 mt-2">
              <Input
                type="file"
                accept="image/*"
                onChange={handleLogoSelect}
                disabled={prepping}
              />
              {(prepResult || brandForm.logo_url) && (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setPrepFile(null)
                    setPrepOriginal(null)
                    setPrepResult(null)
                    setBrandForm((p) => ({ ...p, logo_url: "" }))
                  }}
                >
                  Quitar logo
                </Button>
              )}
            </div>
            <Text className="text-xsmall text-ui-fg-subtle mt-1">
              Al elegir un archivo se le quita el fondo (si es plano) y se
              recortan los márgenes. Revisá la vista previa y guardá.
            </Text>
          </div>
          <div className="flex justify-end">
            <Button
              onClick={handleBrandSave}
              isLoading={saving === "brand"}
            >
              Guardar Marca
            </Button>
          </div>
        </div>
      </Container>

      {/* DATOS BANCARIOS */}
      <Container className="p-0">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <div className="flex items-center gap-2">
            <CreditCard />
            <Heading level="h2">Datos Bancarios y WhatsApp</Heading>
            <Text className="text-ui-fg-subtle text-small">
              (para transferencia)
            </Text>
          </div>
          <div className="flex items-center gap-2">
            <Label className="text-small">Activo</Label>
            <Switch
              checked={bankData.is_active}
              onCheckedChange={(v) =>
                setBankData((p) => ({ ...p, is_active: v }))
              }
            />
          </div>
        </div>
        <div className="px-6 py-4 flex flex-col gap-4">
          <div className="grid grid-cols-1 small:grid-cols-2 gap-4">
            <div>
              <Label>Alias</Label>
              <Input
                placeholder="ffranchesca.test.mp"
                value={bankData.alias}
                onChange={(e) =>
                  setBankData((p) => ({ ...p, alias: e.target.value }))
                }
              />
            </div>
            <div>
              <Label>CBU (22 dígitos)</Label>
              <Input
                placeholder="0000003100000000000000"
                value={bankData.cbu}
                onChange={(e) =>
                  setBankData((p) => ({ ...p, cbu: e.target.value }))
                }
              />
            </div>
          </div>
          <div className="grid grid-cols-1 small:grid-cols-2 gap-4">
            <div>
              <Label>Titular</Label>
              <Input
                placeholder="Ffranchesca Test"
                value={bankData.titular}
                onChange={(e) =>
                  setBankData((p) => ({ ...p, titular: e.target.value }))
                }
              />
            </div>
            <div>
              <Label>Banco</Label>
              <Input
                placeholder="Banco Test"
                value={bankData.banco || ""}
                onChange={(e) =>
                  setBankData((p) => ({ ...p, banco: e.target.value }))
                }
              />
            </div>
          </div>
          <div className="grid grid-cols-1 small:grid-cols-2 gap-4">
            <div>
              <Label>CUIT (opcional)</Label>
              <Input
                placeholder="20-00000000-0"
                value={bankData.cuit || ""}
                onChange={(e) =>
                  setBankData((p) => ({ ...p, cuit: e.target.value }))
                }
              />
            </div>
            <div>
              <Label>WhatsApp (sin +54, ej 3516318939)</Label>
              <Input
                placeholder="3516318939"
                value={bankData.whatsapp || ""}
                onChange={(e) =>
                  setBankData((p) => ({ ...p, whatsapp: e.target.value }))
                }
              />
              <Text className="text-xsmall text-ui-fg-subtle">
                Se usa para botón wa.me en checkout pendiente y delivery
              </Text>
            </div>
          </div>
          <div className="flex justify-end">
            <Button
              onClick={handleBankSave}
              isLoading={saving === "bank"}
            >
              Guardar Datos Bancarios
            </Button>
          </div>
        </div>
      </Container>

      {/* PUNTO DE RETIRO */}
      <Container className="p-0">
        <div className="flex items-center gap-2 px-6 py-4 border-b">
          <MapPin />
          <Heading level="h2">Punto de Retiro</Heading>
          <Text className="text-ui-fg-subtle text-small">
            (se muestra al elegir Retiro en taller)
          </Text>
        </div>
        <div className="px-6 py-4 flex flex-col gap-4">
          <div>
            <Label>Dirección del taller</Label>
            <Input
              placeholder="Manuel Carles 3059, Bº Poeta Lugones, X5008 Córdoba"
              value={pickupAddress}
              onChange={(e) => setPickupAddress(e.target.value)}
            />
          </div>
          <div className="flex justify-end">
            <Button
              onClick={handlePickupSave}
              isLoading={saving === "pickup"}
            >
              Guardar Punto de Retiro
            </Button>
          </div>
        </div>
      </Container>

      {/* REMITENTE EMAILS */}
      <Container className="p-0">
        <div className="flex items-center gap-2 px-6 py-4 border-b">
          <EnvelopeSolid />
          <Heading level="h2">Remitente de Emails</Heading>
          <Text className="text-ui-fg-subtle text-small">
            (confirmaciones, reseteo, envíos)
          </Text>
        </div>
        <div className="px-6 py-4 flex flex-col gap-4">
          <div className="grid grid-cols-1 small:grid-cols-2 gap-4">
            <div>
              <Label>Nombre</Label>
              <Input
                value={emailForm.from_name}
                onChange={(e) =>
                  setEmailForm({ ...emailForm, from_name: e.target.value })
                }
                placeholder="Ffranchesca"
              />
            </div>
            <div>
              <Label>Email remitente</Label>
              <Input
                value={emailForm.from_email}
                onChange={(e) =>
                  setEmailForm({ ...emailForm, from_email: e.target.value })
                }
                placeholder="ventas@ffranchesca.com"
              />
            </div>
          </div>
          <div>
            <Label>Responder a (opcional)</Label>
            <Input
              value={emailForm.reply_to}
              onChange={(e) =>
                setEmailForm({ ...emailForm, reply_to: e.target.value })
              }
              placeholder="hola@ffranchesca.com"
            />
          </div>
          <div className="flex justify-end">
            <Button
              onClick={handleEmailSave}
              isLoading={saving === "email"}
            >
              Guardar Remitente
            </Button>
          </div>
        </div>
      </Container>

      {/* INFO */}
      <Container className="p-0">
        <div className="px-6 py-4 flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <BuildingStorefront className="text-ui-fg-subtle" />
            <Text className="text-small text-ui-fg-subtle">
              El nombre de la opción de envío "Retiro en taller" se configura
              una vez en el seed; la dirección visible al cliente sale del
              Punto de Retiro de arriba.
            </Text>
          </div>
        </div>
      </Container>
    </div>
  )
}

export const config = defineRouteConfig({
  label: "Tienda",
  icon: BuildingStorefront,
})

export default StorePage
