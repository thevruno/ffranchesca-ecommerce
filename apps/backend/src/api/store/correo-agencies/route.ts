import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import CorreoArgentinoApi from "ylazzari-correoargentino"
import { Environment, ProvinceCode } from "ylazzari-correoargentino/enums"
import { isCorreoMockEnabled } from "../../../modules/correo-argentino/mock"

const TTL_MS = 60 * 60 * 1000 // 1h
const cache = new Map<string, { at: number; agencies: any[] }>()

const VALID_PROVINCES = new Set<string>(Object.values(ProvinceCode) as string[])

function hasCreds() {
  return !!(
    process.env.CORREO_ARGENTINO_USER_TOKEN &&
    process.env.CORREO_ARGENTINO_PASSWORD_TOKEN &&
    process.env.CORREO_ARGENTINO_EMAIL &&
    process.env.CORREO_ARGENTINO_PASSWORD
  )
}

/**
 * GET /store/correo-agencies?province=X
 * Lista sucursales de Correo Argentino para una provincia (código de 1 letra).
 * Proxy con caché en memoria (1h). Requiere credenciales MiCorreo en el backend,
 * salvo modo mock (CORREO_ARGENTINO_MOCK=true) que devuelve lista vacía con
 * `mock: true` para testear el flujo sin credenciales.
 */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const province = ((req.query as any)?.province as string || "").toUpperCase()

  if (!province || !VALID_PROVINCES.has(province)) {
    return res.status(400).json({
      message: "Parámetro 'province' inválido. Usá el código de 1 letra (ej. X para Córdoba).",
    })
  }

  if (isCorreoMockEnabled()) {
    return res.json({ agencies: [], mock: true })
  }

  const cached = cache.get(province)
  if (cached && Date.now() - cached.at < TTL_MS) {
    return res.json({ agencies: cached.agencies, cached: true })
  }

  if (!hasCreds()) {
    return res.status(503).json({
      message: "Correo Argentino no configurado en el backend (faltan credenciales MiCorreo).",
      agencies: [],
    })
  }

  try {
    const api = new CorreoArgentinoApi()
    await api.initializeAll({
      userToken: process.env.CORREO_ARGENTINO_USER_TOKEN!,
      passwordToken: process.env.CORREO_ARGENTINO_PASSWORD_TOKEN!,
      email: process.env.CORREO_ARGENTINO_EMAIL!,
      password: process.env.CORREO_ARGENTINO_PASSWORD!,
      environment:
        (process.env.CORREO_ARGENTINO_ENV || "TEST") === "PROD"
          ? Environment.PROD
          : Environment.TEST,
    })
    const agencies = (await api.getAgencies(province as any)) as any[]

    const reduced = (agencies || [])
      .filter((a) => a?.status === "ACTIVE" || a?.status === undefined)
      .map((a) => ({
        code: a.code,
        name: a.name,
        city: a.location?.address?.city || a.location?.address?.locality || "",
        address: [a.location?.address?.streetName, a.location?.address?.streetNumber]
          .filter(Boolean)
          .join(" "),
        postal_code: a.location?.address?.postalCode || "",
        phone: a.phone || "",
      }))

    cache.set(province, { at: Date.now(), agencies: reduced })
    return res.json({ agencies: reduced, cached: false })
  } catch (e: any) {
    return res.status(502).json({
      message: `No se pudieron obtener las sucursales: ${e?.message || e}`,
      agencies: [],
    })
  }
}
