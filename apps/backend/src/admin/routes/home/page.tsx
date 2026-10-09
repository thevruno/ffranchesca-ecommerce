import { defineRouteConfig } from "@medusajs/admin-sdk"
import { PhotoSolid, ShoppingBag } from "@medusajs/icons"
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
              <Label>Link Botón</Label>
              <Input
                placeholder="/store?sortBy=created_at o /collections/novedades"
                value={heroData.cta_link}
                onChange={(e) => setHeroData((p) => ({ ...p, cta_link: e.target.value }))}
              />
              <Text className="text-xsmall text-ui-fg-subtle mt-1">
                Usá /store para ver todos, /store?sortBy=created_at para últimos
              </Text>
            </div>
          </div>

          <div>
            <Label>Imágenes — si cargás más de 1, el hero se vuelve carrusel automático</Label>
            <div className="mt-2 grid grid-cols-2 small:grid-cols-4 gap-3">
              {heroData.images.map((url, idx) => (
                <div key={idx} className="relative aspect-[4/5] rounded-large overflow-hidden border bg-ui-bg-subtle group">
                  <img src={url} alt="" className="w-full h-full object-cover" />
                  <button
                    onClick={() => removeImage(idx)}
                    className="absolute top-1 right-1 bg-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition text-small"
                  >
                    ✕
                  </button>
                  <div className="absolute bottom-1 left-1 bg-black/60 text-white text-xsmall px-2 py-0.5 rounded">
                    {idx + 1}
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
