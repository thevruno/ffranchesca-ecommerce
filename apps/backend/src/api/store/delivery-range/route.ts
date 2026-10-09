import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { isInsideRing } from "./ring"

const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"
const MIN_INTERVAL_MS = 1100 // respeto al límite 1 req/s de Nominatim
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000 // 7 días
const CACHE_MAX = 500

type GeoResult = { lat: number; lon: number } | null

const cache = new Map<string, { at: number; geo: GeoResult }>()
let lastCallAt = 0
let queue: Promise<void> = Promise.resolve()

function normalize(s: unknown): string {
  return String(s || "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase()
}

async function geocode(
  street: string,
  city: string,
  postalcode?: string
): Promise<GeoResult> {
  const key = normalize(`${street}|${city}|${postalcode || ""}`)
  const cached = cache.get(key)
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
    return cached.geo
  }
  if (cache.size >= CACHE_MAX) {
    const oldest = cache.keys().next().value
    if (oldest) cache.delete(oldest)
  }

  // Serializar llamadas + respetar intervalo mínimo
  const run = queue.then(async () => {
    const wait = MIN_INTERVAL_MS - (Date.now() - lastCallAt)
    if (wait > 0) {
      await new Promise((r) => setTimeout(r, wait))
    }
    lastCallAt = Date.now()
    // Búsqueda estructurada (más precisa que q libre para direcciones AR)
    const params = new URLSearchParams({
      format: "json",
      limit: "1",
      country: "Argentina",
      state: "Córdoba",
      city: city || "Córdoba",
      street,
    })
    if (postalcode) {
      params.set("postalcode", postalcode)
    }
    const url = `${NOMINATIM_URL}?${params.toString()}`
    const res = await fetch(url, {
      headers: {
        "User-Agent": "medusa-ffranchesca-store/1.0 (delivery-range-check)",
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) {
      throw new Error(`Nominatim ${res.status}`)
    }
    const [first] = (await res.json()) as { lat: string; lon: string }[]
    if (!first) return null
    const lat = parseFloat(first.lat)
    const lon = parseFloat(first.lon)
    if (Number.isNaN(lat) || Number.isNaN(lon)) return null
    return { lat, lon }
  })
  // La cadena nunca se rompe por un fallo individual
  queue = run.then(
    () => undefined,
    () => undefined
  )

  try {
    const geo = await run
    cache.set(key, { at: Date.now(), geo })
    return geo
  } catch {
    return null
  }
}

/**
 * POST /store/delivery-range { address_1, city?, province?, postal_code? }
 * Indica si la dirección está dentro del anillo de Circunvalación
 * (Córdoba Capital) para delivery por cuenta del cliente.
 * Falla abierta: si no se puede geocodificar, `inside: null`.
 */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const body = (req.body || {}) as {
    address_1?: string
    city?: string
    province?: string
    postal_code?: string
  }

  return check(body, res)
}

/** GET /store/delivery-range?address_1=...&city=...&postal_code=... (idempotente) */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const q = (req.query || {}) as Record<string, string>
  return check(
    {
      address_1: q.address_1,
      city: q.city,
      postal_code: q.postal_code,
    },
    res
  )
}

async function check(
  body: {
    address_1?: string
    city?: string
    province?: string
    postal_code?: string
  },
  res: MedusaResponse
) {
  if (!body.address_1?.trim()) {
    return res.status(400).json({
      message: "Parámetro 'address_1' requerido.",
      inside: null,
    })
  }

  const geo = await geocode(body.address_1, body.city || "", body.postal_code).catch(
    () => null
  )

  if (!geo) {
    return res.json({ inside: null })
  }

  // Sanity: fuera de la zona de Córdoba → fuera del anillo
  if (
    geo.lat < -32.5 ||
    geo.lat > -30.5 ||
    geo.lon < -65.5 ||
    geo.lon > -63.0
  ) {
    return res.json({ inside: false, lat: geo.lat, lon: geo.lon })
  }

  return res.json({
    inside: isInsideRing(geo.lon, geo.lat),
    lat: geo.lat,
    lon: geo.lon,
  })
}
