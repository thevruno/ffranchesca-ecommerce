import {
  Button,
  Input,
  Label,
  Select,
  Switch,
  Text,
  toast,
} from "@medusajs/ui"
import { useState } from "react"
import FeaturedPicker from "./featured-picker"
import {
  CarouselDraft,
  CatalogOption,
  draftToPayload,
  SOURCES,
} from "./carousel-types"

/**
 * Editor de un carrusel (nuevo o existente). Guarda contra
 * /admin/home-sections (POST crear, POST /:id actualizar).
 */
const CarouselEditor = ({
  draft,
  onChange,
  onDelete,
  onMove,
  collections,
  categories,
  products,
  isFirst,
  isLast,
}: {
  draft: CarouselDraft
  onChange: (d: CarouselDraft) => void
  onDelete?: () => void
  onMove: (dir: -1 | 1) => void
  collections: CatalogOption[]
  categories: CatalogOption[]
  products: CatalogOption[]
  isFirst: boolean
  isLast: boolean
}) => {
  const [saving, setSaving] = useState(false)
  const set = (patch: Partial<CarouselDraft>) =>
    onChange({ ...draft, ...patch })

  const save = async () => {
    setSaving(true)
    try {
      const payload = draftToPayload(draft)
      const url = draft.id
        ? `/admin/home-sections/${draft.id}`
        : "/admin/home-sections"
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      })
      if (!res.ok) throw new Error("Error al guardar")
      const data = await res.json()
      const saved = data.section || data
      if (!draft.id && saved?.id) {
        onChange({ ...draft, id: saved.id })
      }
      toast.success(draft.id ? "Carrusel actualizado" : "Carrusel creado")
      return true
    } catch {
      toast.error("Error guardando carrusel")
      return false
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="px-6 py-4 border-b last:border-b-0 flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <Text weight="plus">{draft.title || "(sin título)"}</Text>
        <div className="flex items-center gap-2">
          <Button
            variant="transparent"
            onClick={() => onMove(-1)}
            disabled={isFirst}
            aria-label="Subir"
          >
            ↑
          </Button>
          <Button
            variant="transparent"
            onClick={() => onMove(1)}
            disabled={isLast}
            aria-label="Bajar"
          >
            ↓
          </Button>
          <Label className="text-small">Activo</Label>
          <Switch
            checked={draft.is_active}
            onCheckedChange={(v) => set({ is_active: v })}
          />
          {onDelete && (
            <Button
              variant="transparent"
              onClick={onDelete}
              aria-label="Eliminar carrusel"
            >
              Eliminar
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 small:grid-cols-2 gap-4">
        <div>
          <Label>Título</Label>
          <Input
            placeholder="Últimos Productos"
            value={draft.title}
            onChange={(e) => set({ title: e.target.value })}
          />
        </div>
        <div>
          <Label>Subtítulo (opcional)</Label>
          <Input
            placeholder="Descubrí las novedades"
            value={draft.subtitle}
            onChange={(e) => set({ subtitle: e.target.value })}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 small:grid-cols-3 gap-4">
        <div>
          <Label>Fuente</Label>
          <Select
            value={draft.source}
            onValueChange={(v) => set({ source: v as CarouselDraft["source"] })}
          >
            <Select.Trigger>
              <Select.Value />
            </Select.Trigger>
            <Select.Content>
              {SOURCES.map((s) => (
                <Select.Item key={s.id} value={s.id}>
                  {s.label}
                </Select.Item>
              ))}
            </Select.Content>
          </Select>
        </div>
        {draft.source === "collection" && (
          <div>
            <Label>Colección</Label>
            <Select
              value={draft.collection_id}
              onValueChange={(v) => {
                const found = collections.find((c) => c.id === v)
                set({
                  collection_id: v,
                  collection_handle: found?.handle || "",
                })
              }}
            >
              <Select.Trigger>
                <Select.Value placeholder="Elegí una colección" />
              </Select.Trigger>
              <Select.Content>
                {collections.map((c) => (
                  <Select.Item key={c.id} value={c.id}>
                    {c.title}
                  </Select.Item>
                ))}
              </Select.Content>
            </Select>
          </div>
        )}
        {draft.source === "category" && (
          <div>
            <Label>Categoría</Label>
            <Select
              value={draft.category_id}
              onValueChange={(v) => {
                const found = categories.find((c) => c.id === v)
                set({
                  category_id: v,
                  category_handle: found?.handle || "",
                })
              }}
            >
              <Select.Trigger>
                <Select.Value placeholder="Elegí una categoría" />
              </Select.Trigger>
              <Select.Content>
                {categories.map((c) => (
                  <Select.Item key={c.id} value={c.id}>
                    {c.title}
                  </Select.Item>
                ))}
              </Select.Content>
            </Select>
          </div>
        )}
        <div>
          <Label>Límite</Label>
          <Input
            type="number"
            min={2}
            max={12}
            value={draft.limit}
            onChange={(e) => set({ limit: Number(e.target.value) })}
          />
        </div>
      </div>

      {draft.source === "featured" && (
        <FeaturedPicker
          products={products}
          selectedIds={draft.product_ids}
          onChange={(ids) => set({ product_ids: ids })}
        />
      )}

      <div className="flex justify-end">
        <Button onClick={save} isLoading={saving}>
          {draft.id ? "Guardar Carrusel" : "Crear Carrusel"}
        </Button>
      </div>
    </div>
  )
}

export default CarouselEditor
