import { defineRouteConfig } from "@medusajs/admin-sdk"
import {
  ArrowPath,
  ArrowUturnLeft,
  ChatBubbleLeftRight,
  CheckCircle,
  CreditCard,
  DocumentTextSolid,
  MapPin,
  ShieldCheck,
  Tag,
  TruckFast,
} from "@medusajs/icons"
import {
  Button,
  Container,
  Heading,
  Input,
  Label,
  Select,
  Switch,
  Text,
  Textarea,
  toast,
} from "@medusajs/ui"
import { useEffect, useState } from "react"

type Slot = "product-shipping" | "announcement"

type SiteMessage = {
  id: string
  slot: Slot
  title: string
  body?: string | null
  icon: string
  link?: string | null
  is_active: boolean
  rank: number
}

const ICONS = [
  "truck",
  "card",
  "refresh",
  "back",
  "shield",
  "chat",
  "tag",
  "check",
  "pin",
] as const

const ICON_COMPONENTS: Record<string, typeof TruckFast> = {
  truck: TruckFast,
  card: CreditCard,
  refresh: ArrowPath,
  back: ArrowUturnLeft,
  shield: ShieldCheck,
  chat: ChatBubbleLeftRight,
  tag: Tag,
  check: CheckCircle,
  pin: MapPin,
}

/** Fila editable de un mensaje (draft local + guardado por fila). */
const MessageRow = ({
  message,
  onSaved,
}: {
  message: SiteMessage
  onSaved: (row: SiteMessage) => void
}) => {
  const [draft, setDraft] = useState(message)
  const [saving, setSaving] = useState(false)
  const dirty = JSON.stringify(draft) !== JSON.stringify(message)

  const save = async () => {
    setSaving(true)
    try {
      const res = await fetch("/admin/site-messages", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: draft.id,
          slot: draft.slot,
          title: draft.title.trim(),
          body: draft.body?.trim() || null,
          icon: draft.icon,
          link: draft.link?.trim() || null,
          is_active: draft.is_active,
          rank: draft.rank,
        }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error((err as any)?.message || "Error al guardar")
      }
      const { site_message } = await res.json()
      onSaved(site_message)
      toast.success("Contenido actualizado")
    } catch (e: any) {
      toast.error(e?.message || "Error al guardar")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="px-6 py-4 border-b last:border-b-0 flex flex-col gap-4">
      <div className="grid grid-cols-1 small:grid-cols-[160px_1fr] gap-4">
        <div>
          <Label>Icono</Label>
          <Select
            value={draft.icon}
            onValueChange={(v) => setDraft({ ...draft, icon: v })}
          >
            <Select.Trigger>
              <Select.Value />
            </Select.Trigger>
            <Select.Content>
              {ICONS.map((icon) => {
                const Icon = ICON_COMPONENTS[icon]
                return (
                  <Select.Item key={icon} value={icon}>
                    <span className="flex items-center gap-2">
                      <Icon />
                      {icon}
                    </span>
                  </Select.Item>
                )
              })}
            </Select.Content>
          </Select>
        </div>
        <div>
          <Label>Título</Label>
          <Input
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            placeholder="Título visible"
          />
        </div>
      </div>
      {draft.slot === "product-shipping" && (
        <div>
          <Label>Texto</Label>
          <Textarea
            value={draft.body || ""}
            onChange={(e) => setDraft({ ...draft, body: e.target.value })}
            placeholder="Descripción del bloque"
            rows={2}
          />
        </div>
      )}
      {draft.slot === "announcement" && (
        <div>
          <Label>Link (opcional, ej: /store)</Label>
          <Input
            value={draft.link || ""}
            onChange={(e) => setDraft({ ...draft, link: e.target.value })}
            placeholder="/store"
          />
        </div>
      )}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Label className="text-small">Activo</Label>
          <Switch
            checked={draft.is_active}
            onCheckedChange={(v) =>
              setDraft({ ...draft, is_active: v })
            }
          />
        </div>
        <Button
          variant="secondary"
          onClick={save}
          isLoading={saving}
          disabled={!dirty || !draft.title.trim()}
        >
          Guardar
        </Button>
      </div>
    </div>
  )
}

/** Textos de la ficha de producto y la barra de anuncios del storefront. */
const ContentPage = () => {
  const [loading, setLoading] = useState(true)
  const [messages, setMessages] = useState<SiteMessage[]>([])

  useEffect(() => {
    fetch("/admin/site-messages", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => setMessages(d.site_messages || []))
      .catch(() => toast.error("No se pudieron cargar los contenidos"))
      .finally(() => setLoading(false))
  }, [])

  const bySlot = (slot: Slot) =>
    messages
      .filter((m) => m.slot === slot)
      .sort((a, b) => a.rank - b.rank)

  const handleSaved = (row: SiteMessage) =>
    setMessages((prev) => prev.map((m) => (m.id === row.id ? row : m)))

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
      <Heading level="h1">Contenidos</Heading>
      <Text className="text-ui-fg-subtle">
        Textos e iconos de la ficha de producto y la barra de anuncios. Los
        cambios se reflejan en la tienda al recargar, sin deploy.
      </Text>

      <Container className="p-0">
        <div className="px-6 py-4 border-b">
          <Heading level="h2">Ficha de producto — Envío y devoluciones</Heading>
        </div>
        {bySlot("product-shipping").map((m) => (
          <MessageRow key={m.id} message={m} onSaved={handleSaved} />
        ))}
      </Container>

      <Container className="p-0">
        <div className="px-6 py-4 border-b">
          <Heading level="h2">Barra de anuncios</Heading>
        </div>
        {bySlot("announcement").map((m) => (
          <MessageRow key={m.id} message={m} onSaved={handleSaved} />
        ))}
      </Container>
    </div>
  )
}

export const config = defineRouteConfig({
  label: "Contenidos",
  icon: DocumentTextSolid,
})

export default ContentPage
