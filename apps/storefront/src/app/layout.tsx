import { getThemePalette, ThemePalette } from "@lib/data/theme"
import { getBaseURL } from "@lib/util/env"
import { Metadata, Viewport } from "next"
import { Cormorant_Garamond, Inter } from "next/font/google"
import "styles/globals.css"

/** Negro de cada paleta: funde la UI del navegador con la announcement bar. */
const THEME_COLORS: Record<ThemePalette, string> = {
  actual: "#18181B",
  mauve: "#171517",
  lavender: "#202022",
  plum: "#111112",
  rose: "#1A181A",
}

export async function generateMetadata(): Promise<Metadata> {
  return {
    metadataBase: new URL(getBaseURL()),
  }
}

export async function generateViewport(): Promise<Viewport> {
  const palette = await getThemePalette()
  return {
    themeColor: THEME_COLORS[palette],
  }
}

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
})

const editorial = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-editorial",
  display: "swap",
})

export default async function RootLayout(props: {
  children: React.ReactNode
}) {
  const palette = await getThemePalette()

  return (
    <html
      lang="es"
      data-mode="light"
      data-theme={palette === "actual" ? undefined : palette}
      className={`${inter.variable} ${editorial.variable}`}
    >
      <body>
        <main className="relative">{props.children}</main>
      </body>
    </html>
  )
}
