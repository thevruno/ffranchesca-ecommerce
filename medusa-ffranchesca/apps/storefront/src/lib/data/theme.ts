import { sdk } from "@lib/config"

export type ThemePalette = "actual" | "mauve" | "lavender" | "plum" | "rose"

const KNOWN_PALETTES: ThemePalette[] = [
  "actual",
  "mauve",
  "lavender",
  "plum",
  "rose",
]

/**
 * Paleta activa configurada en el admin (Apariencia).
 * Nunca rompe el render: ante cualquier fallo devuelve "actual".
 */
export const getThemePalette = async (): Promise<ThemePalette> => {
  try {
    const { palette } = await sdk.client.fetch<{ palette: string }>(
      "/store/theme-settings",
      {
        next: { revalidate: 60 },
        cache: "force-cache",
      }
    )
    if (KNOWN_PALETTES.includes(palette as ThemePalette)) {
      return palette as ThemePalette
    }
  } catch {}
  return "actual"
}
