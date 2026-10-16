import { defineRouteConfig } from "@medusajs/admin-sdk"
import { PhotoSolid, ShoppingBag, Trash } from "@medusajs/icons"
import {
  Button,
  Container,
  Heading,
  Input,
  Label,
  Select,
  Switch,
  Text,
  toast,
} from "@medusajs/ui"
import { useEffect, useState } from "react"
import CarouselEditor from "./carousel-editor"
import {
  blankDraft,
  CarouselDraft,
  CatalogOption,
  draftFromSection,
} from "./carousel-types"

type HomeSection = {
  id: string
  handle?: string | null
  type: "hero" | "product_carousel"
  title?: string | null
  subtitle?: string | null
  image_url?: string | null
  images?: string[] | null
  cta_text?: string | null
  cta_link?: string | null
  configuration?: any
  is_active: boolean
  rank: number
}

const HomePage = () => {
  const [sections, setSections] = useState<HomeSection[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState<string | null>(null)

  // Hero form state
  const hero = sections.find((s) => s.type === "hero") || null

  // Carruseles (múltiples, ordenados por rank)
  const [carouselDrafts, setCarouselDrafts] = useState<CarouselDraft[]>([])
  const [collections, setCollections] = useState<CatalogOption[]>([])
  const [categories, setCategories] = useState<CatalogOption[]>([])
  const [catalogProducts, setCatalogProducts] = useState<CatalogOption[]>([])

  const [heroData, setHeroData] = useState({
    title: "",
    subtitle: "",
    images: [] as string[],
    cta_text: "",
    cta_link: "",
    is_active: true,
  })
  const [newImageUrl, setNewImageUrl] = useState("")
  const [uploading, setUploading] = useState(false)

  // Destino del botón del hero (selects en vez de URL a mano).
  // El valor guardado sigue siendo un path string: sin cambios en backend/storefront.
  type CtaMode = "all" | "latest" | "collection" | "category" | "custom"
  const [ctaMode, setCtaMode] = useState<CtaMode>("all")
  const [ctaHandle, setCtaHandle] = useState("")
  const [ctaCustom, setCtaCustom] = useState("")

  const parseCtaLink = (link: string): void => {
    const collection = link.match(/^\/collections\/([\w-]+)\/?$/)
    if (collection) {
      setCtaMode("collection")
      setCtaHandle(collection[1])
      return
    }
    const category = link.match(/^\/categories\/([\w-]+)\/?$/)
    if (category) {
      setCtaMode("category")
      setCtaHandle(category[1])
      return
    }
    if (link.startsWith("/store?sortBy=created_at")) {
      setCtaMode("latest")
      return
    }
    if (link === "/store" || link === "" || link === "/") {
      setCtaMode("all")
      return
    }
    setCtaMode("custom")
    setCtaCustom(link)
  }

  const applyCtaLink = (mode: CtaMode, handle: string, custom: string) => {
    const link =
      mode === "all"
        ? "/store"
        : mode === "latest"
        ? "/store?sortBy=created_at"
        : mode === "collection"
        ? handle
          ? `/collections/${handle}`
          : ""
        : mode === "category"
        ? handle
          ? `/categories/${handle}`
          : ""
        : custom.trim()
    setHeroData((p) => ({ ...p, cta_link: link }))
  }

  const fetchSections = async () => {
    try {
      const res = await fetch("/admin/home-sections", { credentials: "include" })
      const data = await res.json()
      setSections(data.sections || [])
    } catch (e) {
      toast.error("Error cargando secciones")
    }
  }

  const fetchAll = async () => {
    setLoading(true)
    await Promise.all([fetchSections(), fetchCatalogs()])
    setLoading(false)
  }

  useEffect(() => {
    fetchAll()
  }, [])

  // Sincronizar borradores de carruseles con lo guardado (sin pisar ediciones locales)
  const [draftsInit, setDraftsInit] = useState(false)
  useEffect(() => {
    if (draftsInit || loading) return
    const saved = sections
      .filter((s) => s.type === "product_carousel")
      .sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0))
    setCarouselDrafts(
      saved.map((s, i) => draftFromSection(s, i + 1))
    )
    setDraftsInit(true)
  }, [sections, loading, draftsInit])

  useEffect(() => {
    if (hero) {
      setHeroData({
        title: hero.title || "",
        subtitle: hero.subtitle || "",
        images: (hero.images as string[]) || (hero.image_url ? [hero.image_url] : []),
        cta_text: hero.cta_text || "",
        cta_link: hero.cta_link || "",
        is_active: hero.is_active,
      })
      parseCtaLink(hero.cta_link || "/store")
    }
  }, [hero])

  // Catálogos para los desplegables (colecciones, categorías, productos)
  const fetchCatalogs = async () => {
    try {
      const [cols, cats, prods] = await Promise.all([
        fetch("/admin/collections?limit=100&fields=id,title,handle", {
          credentials: "include",
        }).then((r) => r.json()),
        fetch("/admin/product-categories?limit=100&fields=id,name,handle", {
          credentials: "include",
        }).then((r) => r.json()),
        fetch("/admin/products?limit=100&fields=id,title,handle,thumbnail", {
          credentials: "include",
        }).then((r) => r.json()),
      ])
      setCollections(
        (cols.collections || []).map((c: any) => ({
          id: c.id,
          title: c.title,
          handle: c.handle,
        }))
      )
      setCategories(
        (cats.product_categories || []).map((c: any) => ({
          id: c.id,
          title: c.name,
          handle: c.handle,
        }))
      )
      setCatalogProducts(
        (prods.products || []).map((p: any) => ({
          id: p.id,
          title: p.title,
          handle: p.handle,
          thumbnail: p.thumbnail || null,
        }))
      )
    } catch {
      // ignore: los selects quedan vacíos pero no rompen
    }
  }

  const handleHeroSave = async () => {
    setSaving("hero")
    try {
      const payload = {
        type: "hero",
        handle: "hero-main",
        title: heroData.title || null,
        subtitle: heroData.subtitle || null,
        images: heroData.images,
        image_url: heroData.images[0] || null,
        cta_text: heroData.cta_text || null,
        cta_link: heroData.cta_link || null,
        is_active: heroData.is_active,
        rank: 0,
      }
      if (hero) {
        await fetch(`/admin/home-sections/${hero.id}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(payload),
        })
        toast.success("Hero actualizado")
      } else {
        await fetch("/admin/home-sections", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(payload),
        })
        toast.success("Hero creado")
      }
      await fetchSections()
    } catch (e) {
      toast.error("Error guardando hero")
    } finally {
      setSaving(null)
    }
  }

  // --- Carruseles múltiples ---
  const renumber = (drafts: CarouselDraft[]) =>
    drafts.map((d, i) => ({ ...d, rank: i + 1 }))

  const persistOrder = async (drafts: CarouselDraft[]) => {
    // Guarda el orden (rank) de los ya creados; los nuevos lo toman al crearse
    try {
      await Promise.all(
        drafts
          .filter((d) => d.id)
          .map((d) =>
            fetch(`/admin/home-sections/${d.id}`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              credentials: "include",
              body: JSON.stringify({ rank: d.rank }),
            })
          )
      )
    } catch {
      toast.error("Error guardando el orden")
    }
  }

  const addCarousel = () => {
    setCarouselDrafts((prev) => [...prev, blankDraft(prev.length + 1)])
  }

  const moveCarousel = (index: number, dir: -1 | 1) => {
    setCarouselDrafts((prev) => {
      const next = [...prev]
      const j = index + dir
      if (j < 0 || j >= next.length) return prev
      const [moved] = next.splice(index, 1)
      next.splice(j, 0, moved)
      const ordered = renumber(next)
      persistOrder(ordered)
      return ordered
    })
  }

  const deleteCarousel = async (index: number) => {
    const draft = carouselDrafts[index]
    if (draft?.id) {
      try {
        await fetch(`/admin/home-sections/${draft.id}`, {
          method: "DELETE",
          credentials: "include",
        })
        toast.success("Carrusel eliminado")
      } catch {
        toast.error("Error eliminando carrusel")
        return
      }
    }
    setCarouselDrafts((prev) => renumber(prev.filter((_, i) => i !== index)))
  }

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append("files", file)
      const res = await fetch("/admin/uploads", {
        method: "POST",
        credentials: "include",
        body: formData,
      })
      const data = await res.json()
      const url = data.files?.[0]?.url
      if (url) {
        setHeroData((prev) => ({ ...prev, images: [...prev.images, url] }))
        toast.success("Imagen subida")
      }
    } catch {
      toast.error("Error subiendo imagen")
    } finally {
      setUploading(false)
    }
  }

  const addImageUrl = () => {
    if (!newImageUrl.trim()) return
    setHeroData((prev) => ({ ...prev, images: [...prev.images, newImageUrl.trim()] }))
    setNewImageUrl("")
  }

  const removeImage = (idx: number) => {
    setHeroData((prev) => ({ ...prev, images: prev.images.filter((_, i) => i !== idx) }))
  }

  // Orden del carrusel: 1 = primera slide. Se persiste con Guardar Hero.
  const moveImage = (idx: number, dir: -1 | 1) => {
    setHeroData((prev) => {
      const next = [...prev.images]
      const j = idx + dir
      if (j < 0 || j >= next.length) return prev
      ;[next[idx], next[j]] = [next[j], next[idx]]
      return { ...prev, images: next }
    })
  }

  if (loading) {
    return (
      <Container className="p-0">
        <div className="px-6 py-4">
          <Text>Cargando...</Text>
        </div>
      </Container>
    )
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      <Heading level="h1">Home - Gestión de Contenido</Heading>
      <Text className="text-ui-fg-subtle">
        Gestioná el hero, carrusel y datos de pago/entrega. Los cambios se reflejan inmediatamente en el storefront.
      </Text>

      {/* HERO */}
      <Container className="p-0">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <div className="flex items-center gap-2">
            <PhotoSolid />
            <Heading level="h2">Hero Principal</Heading>
            <Text className="text-ui-fg-subtle text-small">(único, con carrusel si hay &gt;1 imagen)</Text>
          </div>
          <div className="flex items-center gap-2">
            <Label className="text-small">Activo</Label>
            <Switch
              checked={heroData.is_active}
              onCheckedChange={(v) => setHeroData((p) => ({ ...p, is_active: v }))}
            />
          </div>
        </div>

        <div className="px-6 py-4 flex flex-col gap-6">
          <div className="grid grid-cols-1 small:grid-cols-2 gap-4">
            <div>
              <Label>Título (H1 grande)</Label>
              <Input
                placeholder="Ej: Nuevos Lanzamientos 2026"
                value={heroData.title}
                onChange={(e) => setHeroData((p) => ({ ...p, title: e.target.value }))}
              />
            </div>
            <div>
              <Label>Subtítulo</Label>
              <Input
                placeholder="Ej: Diseñado en Córdoba"
                value={heroData.subtitle}
                onChange={(e) => setHeroData((p) => ({ ...p, subtitle: e.target.value }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 small:grid-cols-2 gap-4">
            <div>
              <Label>Texto Botón</Label>
              <Input
                placeholder="Ver últimos lanzamientos"
                value={heroData.cta_text}
                onChange={(e) => setHeroData((p) => ({ ...p, cta_text: e.target.value }))}
              />
            </div>
            <div>
              <Label>Destino Botón</Label>
              <Select
                value={ctaMode}
                onValueChange={(v) => {
                  const mode = v as typeof ctaMode
                  setCtaMode(mode)
                  // Al cambiar de destino, elegir algo válido de una vez.
                  const handle =
                    mode === "collection"
                      ? collections.some((c) => c.handle === ctaHandle)
                        ? ctaHandle
                        : collections[0]?.handle || ""
                      : mode === "category"
                      ? categories.some((c) => c.handle === ctaHandle)
                        ? ctaHandle
                        : categories[0]?.handle || ""
                      : ctaHandle
                  setCtaHandle(handle)
                  applyCtaLink(mode, handle, ctaCustom)
                }}
              >
                <Select.Trigger>
                  <Select.Value placeholder="Elegí el destino" />
                </Select.Trigger>
                <Select.Content>
                  <Select.Item value="all">Todos los productos</Select.Item>
                  <Select.Item value="latest">Últimos lanzamientos</Select.Item>
                  <Select.Item value="collection">Una colección…</Select.Item>
                  <Select.Item value="category">Una categoría…</Select.Item>
                  <Select.Item value="custom">Link personalizado…</Select.Item>
                </Select.Content>
              </Select>
              {(ctaMode === "collection" || ctaMode === "category") && (
                <div className="mt-2">
                  <Select
                    value={ctaHandle}
                    onValueChange={(v) => {
                      setCtaHandle(v)
                      applyCtaLink(ctaMode, v, ctaCustom)
                    }}
                  >
                    <Select.Trigger>
                      <Select.Value
                        placeholder={
                          ctaMode === "collection"
                            ? "Elegí una colección"
                            : "Elegí una categoría"
                        }
                      />
                    </Select.Trigger>
                    <Select.Content>
                      {(ctaMode === "collection" ? collections : categories).map(
                        (c) => (
                          <Select.Item key={c.id} value={c.handle}>
                            {c.title}
                          </Select.Item>
                        )
                      )}
                    </Select.Content>
                  </Select>
                </div>
              )}
              {ctaMode === "custom" && (
                <div className="mt-2">
                  <Input
                    placeholder="/ofertas o https://…"
                    value={ctaCustom}
                    onChange={(e) => {
                      setCtaCustom(e.target.value)
                      applyCtaLink(ctaMode, ctaHandle, e.target.value)
                    }}
                  />
                </div>
              )}
              <Text className="text-xsmall text-ui-fg-subtle mt-1">
                Va a: {heroData.cta_link || "/store (por defecto)"}
              </Text>
            </div>
          </div>

          <div>
            <Label>Imágenes — El orden es el del carrusel: 1 = primera.</Label>
            <div className="mt-2 grid grid-cols-3 small:grid-cols-6 gap-2">
              {heroData.images.map((url, idx) => (
                <div key={`${url}-${idx}`} className="relative aspect-[4/5] rounded-md overflow-hidden border bg-ui-bg-subtle group">
                  <img src={url} alt={`Slide ${idx + 1}`} className="w-full h-full object-cover" />
                  <button
                    onClick={() => removeImage(idx)}
                    aria-label={`Quitar imagen ${idx + 1}`}
                    title="Quitar"
                    className="absolute top-1 right-1 h-6 w-6 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition"
                  >
                    <Trash className="h-3 w-3" />
                  </button>
                  <div className="absolute bottom-1 left-1 bg-black/60 text-white text-xsmall px-2 py-0.5 rounded">
                    {idx + 1}
                  </div>
                  <div className="absolute bottom-1 right-1 flex gap-1 opacity-0 group-hover:opacity-100 transition">
                    <button
                      onClick={() => moveImage(idx, -1)}
                      disabled={idx === 0}
                      aria-label="Mover antes"
                      title="Mover antes"
                      className="h-6 w-6 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center disabled:opacity-30 text-small leading-none"
                    >
                      ‹
                    </button>
                    <button
                      onClick={() => moveImage(idx, 1)}
                      disabled={idx === heroData.images.length - 1}
                      aria-label="Mover después"
                      title="Mover después"
                      className="h-6 w-6 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center disabled:opacity-30 text-small leading-none"
                    >
                      ›
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-3 flex gap-2">
              <Input placeholder="https://... pegar URL imagen" value={newImageUrl} onChange={(e) => setNewImageUrl(e.target.value)} />
              <Button variant="secondary" onClick={addImageUrl}>Añadir URL</Button>
            </div>

            <div className="mt-2">
              <Label>O subir archivo</Label>
              <Input type="file" accept="image/*" onChange={handleUpload} disabled={uploading} />
              {uploading && <Text className="text-xsmall">Subiendo...</Text>}
            </div>
          </div>

          <div className="flex justify-end">
            <Button onClick={handleHeroSave} isLoading={saving === "hero"}>
              Guardar Hero
            </Button>
          </div>
        </div>
      </Container>

      {/* CAROUSELS (múltiples) */}
      <Container className="p-0">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <div className="flex items-center gap-2">
            <ShoppingBag />
            <Heading level="h2">Carruseles de Productos</Heading>
            <Text className="text-ui-fg-subtle text-small">
              (debajo del hero, en orden)
            </Text>
          </div>
          <Button variant="secondary" onClick={addCarousel}>
            Agregar carrusel
          </Button>
        </div>

        {carouselDrafts.length === 0 && (
          <div className="px-6 py-4">
            <Text className="text-ui-fg-subtle text-small">
              No hay carruseles. Agregá uno para mostrar productos en el home.
            </Text>
          </div>
        )}
        {carouselDrafts.map((draft, i) => (
          <CarouselEditor
            key={draft.id || `new-${i}`}
            draft={draft}
            onChange={(d) =>
              setCarouselDrafts((prev) =>
                prev.map((p, j) => (j === i ? d : p))
              )
            }
            onDelete={() => deleteCarousel(i)}
            onMove={(dir) => moveCarousel(i, dir)}
            collections={collections}
            categories={categories}
            products={catalogProducts}
            isFirst={i === 0}
            isLast={i === carouselDrafts.length - 1}
          />
        ))}
      </Container>

      {/* INFO */}
      <Container className="p-0">
        <div className="px-6 py-4 flex flex-col gap-2">
          <Text className="text-small text-ui-fg-subtle">
            Tip: El home se actualiza al guardar. Para hero múltiples imágenes → carrusel automático con dots. Los datos del negocio se editan en Tienda.
          </Text>
        </div>
      </Container>
    </div>
  )
}

export const config = defineRouteConfig({
  label: "Home",
  icon: PhotoSolid,
})

export default HomePage
