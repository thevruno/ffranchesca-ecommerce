import { sdk } from "@lib/config"

export type LogoSize = "small" | "medium" | "large"

const KNOWN_SIZES: LogoSize[] = ["small", "medium", "large"]

export type Brand = {
  store_name: string
  logo_url: string | null
  logo_size: LogoSize
}

const FALLBACK_BRAND: Brand = {
  store_name: "FFRANCHESCA",
  logo_url: null,
  logo_size: "medium",
}

/**
 * Marca configurada en el admin (Tienda → Marca).
 * Nunca rompe el render: ante cualquier fallo devuelve el fallback.
 */
export const getBrand = async (): Promise<Brand> => {
  try {
    const brand = await sdk.client.fetch<Brand>("/store/brand-settings", {
      next: { revalidate: 60 },
      cache: "force-cache",
    })
    return {
      store_name: brand.store_name || FALLBACK_BRAND.store_name,
      logo_url: brand.logo_url || null,
      logo_size: KNOWN_SIZES.includes(brand.logo_size)
        ? brand.logo_size
        : FALLBACK_BRAND.logo_size,
    }
  } catch {}
  return FALLBACK_BRAND
}
