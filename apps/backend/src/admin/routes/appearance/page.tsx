import { defineRouteConfig } from "@medusajs/admin-sdk"
import { SwatchSolid } from "@medusajs/icons"
import {
  Badge,
  Button,
  Container,
  Heading,
  Text,
  toast,
} from "@medusajs/ui"
import { useEffect, useState } from "react"

type Palette = "actual" | "mauve" | "lavender" | "plum" | "rose"

const PALETTES: {
  id: Palette
  name: string
  description: string
  swatches: string[]
}[] = [
  {
    id: "actual",
    name: "Actual",
    description: "Paleta original de la tienda, neutra y limpia.",
    swatches: ["#FFFFFF", "#18181B", "#E4E4E7", "#3B82F6"],
  },
  {
    id: "mauve",
    name: "Mauve Editorial",
    description:
      "Lencería minimalista premium: off-white, negro y malva como acento.",
    swatches: ["#FAF9F7", "#171517", "#D8D4D8", "#B788B6"],
  },
  {
    id: "lavender",
    name: "Lavender Soft",
    description: "Lavanda suave y gris perla sobre blanco puro.",
    swatches: ["#FFFFFF", "#202022", "#E3E0E4", "#B8A3BA"],
  },
  {
    id: "plum",
    name: "Deep Plum",
    description: "Ciruela profunda como acento, base marfil cálida.",
    swatches: ["#F8F6F3", "#111112", "#D2CDD0", "#6F556F"],
  },
  {
    id: "rose",
    name: "Rose Mauve",
    description: "Malva rosado empolvado con negro cálido.",
    swatches: ["#FBFAF8", "#1A181A", "#DED9D9", "#B98E9F"],
  },
]

/** Paleta activa del storefront. Se aplica sin deploy ni rebuild. */
const AppearancePage = () => {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState<Palette | null>(null)
  const [palette, setPalette] = useState<Palette>("actual")

  useEffect(() => {
    fetch("/admin/theme-settings", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        const p = d.theme_settings?.palette
        if (["actual", "mauve", "lavender", "plum", "rose"].includes(p)) {
          setPalette(p)
        }
      })
      .catch(() => toast.error("No se pudo cargar la paleta"))
      .finally(() => setLoading(false))
  }, [])

  const save = async (id: Palette) => {
    setSaving(id)
    try {
      const res = await fetch("/admin/theme-settings", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ palette: id }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error((err as any)?.message || "Error al guardar")
      }
      setPalette(id)
      toast.success("Paleta actualizada. Recargá la tienda para verla.")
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
      <Heading level="h1">Apariencia</Heading>
      <Text className="text-ui-fg-subtle">
        Paleta de colores del storefront. El cambio se aplica al recargar la
        tienda, sin deploy.
      </Text>

      <Container className="p-0">
        <div className="flex items-center gap-2 px-6 py-4 border-b">
          <SwatchSolid />
          <Heading level="h2">Paleta activa</Heading>
        </div>
        <div className="px-6 py-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {PALETTES.map((p) => {
            const active = palette === p.id
            return (
              <div
                key={p.id}
                className="rounded-lg border border-ui-border-base p-5 flex flex-col gap-4"
              >
                <div className="flex gap-2">
                  {p.swatches.map((c) => (
                    <span
                      key={c}
                      className="w-10 h-10 rounded-md border border-ui-border-base"
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <Text weight="plus">{p.name}</Text>
                  {active && (
                    <Badge color="green" size="xsmall">
                      Activa
                    </Badge>
                  )}
                </div>
                <Text className="text-ui-fg-subtle">{p.description}</Text>
                <div>
                  <Button
                    variant={active ? "transparent" : "secondary"}
                    onClick={() => save(p.id)}
                    isLoading={saving === p.id}
                    disabled={active || saving !== null}
                  >
                    {active ? "Activa" : "Activar"}
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      </Container>
    </div>
  )
}

export const config = defineRouteConfig({
  label: "Apariencia",
  icon: SwatchSolid,
})

export default AppearancePage
