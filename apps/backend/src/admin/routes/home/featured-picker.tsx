import { Label, Text } from "@medusajs/ui"
import { useMemo, useState } from "react"
import { CatalogOption } from "./carousel-types"

/**
 * Multi-select de productos con buscador. El orden de selección
 * es el orden del carrusel.
 */
const FeaturedPicker = ({
  products,
  selectedIds,
  onChange,
}: {
  products: CatalogOption[]
  selectedIds: string[]
  onChange: (ids: string[]) => void
}) => {
  const [query, setQuery] = useState("")

  const selected = useMemo(
    () =>
      selectedIds
        .map((id) => products.find((p) => p.id === id))
        .filter((p): p is CatalogOption => !!p),
    [selectedIds, products]
  )

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    return products
      .filter((p) => !selectedIds.includes(p.id))
      .filter((p) => !q || p.title.toLowerCase().includes(q))
      .slice(0, 20)
  }, [products, selectedIds, query])

  const toggle = (id: string) => {
    onChange(
      selectedIds.includes(id)
        ? selectedIds.filter((s) => s !== id)
        : [...selectedIds, id]
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <Label>
        Productos estrella ({selectedIds.length} elegidos, en orden)
      </Label>
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selected.map((p, idx) => (
            <button
              key={p.id}
              type="button"
              onClick={() => toggle(p.id)}
              title="Quitar"
              className="flex items-center gap-2 border border-ui-border-base rounded-md pl-1 pr-2 py-1 bg-ui-bg-subtle hover:bg-ui-bg-subtle-hover text-small"
            >
              <span className="text-ui-fg-muted font-medium">{idx + 1}</span>
              {p.thumbnail ? (
                <img
                  src={p.thumbnail}
                  alt=""
                  className="w-8 h-8 object-cover rounded"
                />
              ) : (
                <span className="w-8 h-8 rounded bg-ui-bg-base border border-ui-border-base" />
              )}
              <span className="max-w-[160px] truncate">{p.title}</span>
              <span aria-hidden="true">✕</span>
            </button>
          ))}
        </div>
      )}
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Buscar producto para agregar…"
        className="w-full border rounded-md h-9 px-3 bg-ui-bg-base text-small"
      />
      <div className="max-h-48 overflow-y-auto border border-ui-border-base rounded-md divide-y divide-ui-border-base">
        {results.length === 0 && (
          <Text className="text-small text-ui-fg-subtle px-3 py-2">
            Sin resultados.
          </Text>
        )}
        {results.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => toggle(p.id)}
            className="w-full flex items-center gap-3 px-3 py-2 hover:bg-ui-bg-subtle text-left text-small"
          >
            {p.thumbnail ? (
              <img
                src={p.thumbnail}
                alt=""
                className="w-8 h-8 object-cover rounded shrink-0"
              />
            ) : (
              <span className="w-8 h-8 rounded bg-ui-bg-subtle border border-ui-border-base shrink-0" />
            )}
            <span className="truncate">{p.title}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

export default FeaturedPicker
