import { HttpTypes } from "@medusajs/types"
import { NextRequest, NextResponse } from "next/server"

const BACKEND_URL = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL
const PUBLISHABLE_API_KEY = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY
const DEFAULT_REGION = process.env.NEXT_PUBLIC_DEFAULT_REGION || "dk"

const regionMapCache = {
  regionMap: new Map<string, HttpTypes.StoreRegion>(),
  regionMapUpdated: Date.now(),
}

// El backend (Render Free) puede estar dormido y tardar 60-180s en despertar,
// pero el Edge corta el middleware a los ~25-30s (504 MIDDLEWARE_INVOCATION_TIMEOUT).
// Por eso el fetch lleva timeout corto y fallback: la tienda es mono-región (`ar`),
// así que ante cualquier fallo redirigimos a la región por defecto en vez de explotar.
const REGION_FETCH_TIMEOUT_MS = 4000
// Cooldown para no colgar cada navegación cuando el back está caído/dormido.
// El Edge es efímero: esto solo ayuda a instancias tibias, pero evita el peor caso.
let fallbackMap: Map<string, HttpTypes.StoreRegion> | null = null
let fallbackUntil = 0

function getFallbackRegionMap(): Map<string, HttpTypes.StoreRegion> {
  const now = Date.now()
  if (!fallbackMap || now >= fallbackUntil) {
    fallbackMap = new Map([
      [
        DEFAULT_REGION,
        { countries: [{ iso_2: DEFAULT_REGION }] } as HttpTypes.StoreRegion,
      ],
    ])
    fallbackUntil = now + 60_000
  }
  return fallbackMap
}

async function getRegionMap(cacheId: string) {
  const { regionMap, regionMapUpdated } = regionMapCache

  if (!BACKEND_URL) {
    throw new Error(
      "Middleware.ts: Error fetching regions. Did you set up regions in your Medusa Admin and define a NEXT_PUBLIC_MEDUSA_BACKEND_URL environment variable."
    )
  }

  if (
    !regionMap.keys().next().value ||
    regionMapUpdated < Date.now() - 3600 * 1000
  ) {
    try {
      // Fetch regions from Medusa. We can't use the JS client here because middleware is running on Edge and the client needs a Node environment.
      const response = await fetch(`${BACKEND_URL}/store/regions`, {
        method: "GET",
        headers: {
          "x-publishable-api-key": PUBLISHABLE_API_KEY!,
        },
        next: {
          revalidate: 3600,
          tags: [`regions-${cacheId}`],
        },
        cache: "force-cache",
        signal: AbortSignal.timeout(REGION_FETCH_TIMEOUT_MS),
      })

      if (!response.ok) {
        throw new Error(`Backend returned ${response.status}`)
      }

      const json = await response.json()

      const { regions } = json

      if (!regions?.length) {
        return new Map<string, HttpTypes.StoreRegion>()
      }

      // Create a map of country codes to regions.
      regions.forEach((region: HttpTypes.StoreRegion) => {
        region.countries?.forEach((c) => {
          regionMapCache.regionMap.set(c.iso_2 ?? "", region)
        })
      })

      regionMapCache.regionMapUpdated = Date.now()
    } catch {
      // Back dormido/caído o timeout: usar caché vieja si existe,
      // si no fallback a la región por defecto (nunca un 504 por este fetch).
      if (regionMapCache.regionMap.keys().next().value) {
        return regionMapCache.regionMap
      }
      return getFallbackRegionMap()
    }
  }

  return regionMapCache.regionMap
}

/**
 * Fetches regions from Medusa and sets the region cookie.
 * @param request
 * @param response
 */
async function getCountryCode(
  request: NextRequest,
  regionMap: Map<string, HttpTypes.StoreRegion | number>
) {
  let countryCode

  const urlCountryCode = request.nextUrl.pathname.split("/")[1]?.toLowerCase()

  // Cloudflare Workers provides country via request.cf.country
  const cloudflareCountryCode = (request as { cf?: { country?: string } }).cf?.country?.toLowerCase()

  // Vercel provides x-vercel-ip-country header
  const vercelCountryCode = request.headers
    .get("x-vercel-ip-country")
    ?.toLowerCase()

  if (urlCountryCode && regionMap.has(urlCountryCode)) {
    countryCode = urlCountryCode
  } else if (cloudflareCountryCode && regionMap.has(cloudflareCountryCode)) {
    countryCode = cloudflareCountryCode
  } else if (vercelCountryCode && regionMap.has(vercelCountryCode)) {
    countryCode = vercelCountryCode
  } else if (regionMap.has(DEFAULT_REGION)) {
    countryCode = DEFAULT_REGION
  } else if (regionMap.keys().next().value) {
    countryCode = regionMap.keys().next().value
  }

  return countryCode
}

/**
 * Middleware to handle region selection and onboarding status.
 */
export async function middleware(request: NextRequest) {
  // Última defensa: el middleware nunca debe tirar 500/504.
  // Ante cualquier error, redirigir a la región por defecto.
  try {
    return await handleMiddleware(request)
  } catch {
    const redirectPath =
      request.nextUrl.pathname === "/" ? "" : request.nextUrl.pathname
    const queryString = request.nextUrl.search || ""
    return NextResponse.redirect(
      `${request.nextUrl.origin}/${DEFAULT_REGION}${redirectPath}${queryString}`,
      307
    )
  }
}

async function handleMiddleware(request: NextRequest) {
  if (request.nextUrl.pathname.includes(".")) {
    return NextResponse.next()
  }

  const cacheIdCookie = request.cookies.get("_medusa_cache_id")
  const cacheId = cacheIdCookie?.value || crypto.randomUUID()

  const regionMap = await getRegionMap(cacheId)
  const countryCode = await getCountryCode(request, regionMap)

  // if the country code is available, use it, otherwise use the default region
  const country = countryCode || DEFAULT_REGION
  const firstPathSegment = request.nextUrl.pathname.split("/")[1]?.toLowerCase()
  const urlHasCountry = firstPathSegment === country.toLowerCase()

  if (urlHasCountry) {
    if (!cacheIdCookie) {
      const response = NextResponse.next()
      response.cookies.set("_medusa_cache_id", cacheId, {
        maxAge: 60 * 60 * 24,
      })
      return response
    }
    return NextResponse.next()
  }

  // if the url doesn't have the country, redirect to it
  const redirectPath =
    request.nextUrl.pathname === "/" ? "" : request.nextUrl.pathname
  const queryString = request.nextUrl.search || ""
  const redirectUrl = `${request.nextUrl.origin}/${country}${redirectPath}${queryString}`

  return NextResponse.redirect(redirectUrl, 307)
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|manifest.json|robots.txt|sitemap.xml|opengraph-image|twitter-image|icon|images|assets|png|svg|jpg|jpeg|gif|webp).*)",
  ],
}
