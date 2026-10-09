export type CarouselSource = "latest" | "collection" | "category" | "featured"

export type CarouselDraft = {
  id?: string
  title: string
  subtitle: string
  is_active: boolean
  rank: number
  limit: number
  source: CarouselSource
  collection_id: string
  collection_handle: string
  category_id: string
  category_handle: string
  product_ids: string[]
}

export type CatalogOption = {
  id: string
  title: string
  handle: string
  thumbnail?: string | null
}

export const SOURCES: { id: CarouselSource; label: string }[] = [
  { id: "latest", label: "Últimos productos" },
  { id: "collection", label: "Por colección" },
  { id: "category", label: "Por categoría" },
  { id: "featured", label: "Productos estrella" },
]

export const draftFromSection = (s: any, fallbackRank: number): CarouselDraft => {
  const cfg = s?.configuration || {}
  const source: CarouselSource = ["latest", "collection", "category", "featured"].includes(
    cfg.source
  )
    ? cfg.source
    : "latest"
  return {
    id: s?.id,
    title: s?.title || "",
    subtitle: s?.subtitle || "",
    is_active: s?.is_active ?? true,
    rank: s?.rank ?? fallbackRank,
    limit: cfg.limit || 8,
    source,
    collection_id: cfg.collection_id || "",
    collection_handle: cfg.collection_handle || "",
    category_id: cfg.category_id || "",
    category_handle: cfg.category_handle || "",
    product_ids: Array.isArray(cfg.product_ids) ? cfg.product_ids : [],
  }
}

export const blankDraft = (rank: number): CarouselDraft => ({
  title: "",
  subtitle: "",
  is_active: true,
  rank,
  limit: 8,
  source: "latest",
  collection_id: "",
  collection_handle: "",
  category_id: "",
  category_handle: "",
  product_ids: [],
})

export const draftToPayload = (d: CarouselDraft) => ({
  type: "product_carousel",
  handle: d.id ? undefined : `carousel-${Date.now()}`,
  title: d.title || null,
  subtitle: d.subtitle || null,
  configuration: {
    source: d.source,
    collection_id: d.collection_id || null,
    collection_handle: d.collection_handle || null,
    category_id: d.category_id || null,
    category_handle: d.category_handle || null,
    product_ids: d.source === "featured" ? d.product_ids : [],
    limit: Number(d.limit) || 8,
  },
  is_active: d.is_active,
  rank: d.rank,
})
