import { getBrand, type LogoSize } from "@lib/data/brand"
import Image from "next/image"

/**
 * Altura del logo por preset. Header h-16 (64px): large h-14 (56px)
 * deja 4px ópticos arriba/abajo — aire sin padding invisible.
 * (py en un <img> sin fondo no crea aire visible y desborda: h-14 + py-1 = 64px flush.)
 */
const HEADER_HEIGHT: Record<LogoSize, string> = {
  small: "h-8",
  medium: "h-10",
  large: "h-14",
}
/** Footer con más aire: un nivel más grande. */
const FOOTER_HEIGHT: Record<LogoSize, string> = {
  small: "h-10",
  medium: "h-12",
  large: "h-16",
}

type BrandLogoProps = {
  /** Dónde se muestra: define la escala del preset del CMS. */
  placement?: "header" | "footer"
  /** Clases del wordmark cuando no hay logo cargado. */
  textClassName?: string
  /** El logo del header está above the fold. */
  priority?: boolean
  /** Alto fijo (override, ej. pruebas). Si se pasa, ignora el preset. */
  imageClassName?: string
}

/**
 * Logo de la tienda desde el CMS (Admin → Tienda → Marca).
 * Tamaño S/M/L configurable sin deploy. Sin logo: wordmark.
 * Nunca rompe el render.
 */
export default async function BrandLogo({
  placement = "header",
  textClassName = "",
  priority = false,
  imageClassName,
}: BrandLogoProps) {
  const { store_name, logo_url, logo_size } = await getBrand()

  if (logo_url) {
    const heightClass =
      imageClassName ||
      (placement === "footer" ? FOOTER_HEIGHT : HEADER_HEIGHT)[logo_size]
    return (
      <Image
        src={logo_url}
        alt={store_name}
        width={575}
        height={230}
        className={`w-auto ${heightClass}`}
        priority={priority}
      />
    )
  }

  return <span className={textClassName}>{store_name}</span>
}
