import { sdk } from "@lib/config"

export type SiteMessage = {
  id: string
  slot: "product-shipping" | "announcement"
  title: string
  body?: string | null
  icon: string
  link?: string | null
  is_active: boolean
  rank: number
}

/** Textos por defecto de la ficha (igual que el seed). Nunca deja la ficha vacía. */
export const FALLBACK_SHIPPING_BLOCKS: SiteMessage[] = [
  {
    id: "fallback-shipping",
    slot: "product-shipping",
    title: "Entrega rápida",
    body: "Enviamos a todo el país por Correo Argentino: a domicilio o a sucursal. Los tiempos dependen de tu localidad y los ves al finalizar la compra.",
    icon: "truck",
    link: null,
    is_active: true,
    rank: 0,
  },
  {
    id: "fallback-exchange",
    slot: "product-shipping",
    title: "Cambios simples",
    body: "¿El talle no te quedó bien? Sin problema: lo cambiamos por otro talle o producto.",
    icon: "refresh",
    link: null,
    is_active: true,
    rank: 1,
  },
  {
    id: "fallback-returns",
    slot: "product-shipping",
    title: "Devoluciones simples",
    body: "Devolvé tu producto y te reintegramos el dinero. Sin preguntas incómodas: queremos que tu cambio sea lo más simple posible.",
    icon: "back",
    link: null,
    is_active: true,
    rank: 2,
  },
]

/**
 * Mensajes activos de un slot (Admin → Contenidos).
 * Con fallback según el slot: la ficha usa los textos por defecto,
 * la barra devuelve vacío (y se oculta) si no hay nada.
 */
export const listSiteMessages = async (
  slot: SiteMessage["slot"]
): Promise<SiteMessage[]> => {
  try {
    const { site_messages } = await sdk.client.fetch<{
      site_messages: SiteMessage[]
    }>(`/store/site-messages?slot=${slot}`, {
      next: { revalidate: 60 },
      cache: "force-cache",
    })
    const rows = (site_messages || []).filter((m) => m.is_active)
    if (rows.length > 0) {
      return rows
    }
  } catch {}
  return slot === "product-shipping" ? FALLBACK_SHIPPING_BLOCKS : []
}
