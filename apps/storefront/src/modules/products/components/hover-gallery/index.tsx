"use client"

import { useIntersection } from "@lib/hooks/use-in-view"
import { clx } from "@modules/common/components/ui"
import Image from "next/image"
import { useEffect, useRef, useState } from "react"

import PlaceholderImage from "@modules/common/icons/placeholder-image"

const ROTATE_MS = 1700
const ROTATE_FIRST_MS = 300
const ROTATE_MOBILE_MS = 3000

type HoverGalleryProps = {
  images: string[]
}

/**
 * Galería de card: crossfade entre fotos (sin carousel).
 * Desktop: rota al hover. Mobile: rota sola mientras es visible.
 * Con 0-1 fotos se comporta como imagen estática.
 */
const HoverGallery = ({ images }: HoverGalleryProps) => {
  const [index, setIndex] = useState(0)
  const [hovering, setHovering] = useState(false)
  const [canHover, setCanHover] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)
  const [mounted, setMounted] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const inView = useIntersection(ref, "0px")

  // Desktop con mouse: solo al hover. Touch: auto al estar visible.
  // `mounted` garantiza que el primer render del cliente sea idéntico al
  // del servidor (sin dots ni rotación) y evita hydration mismatch.
  useEffect(() => {
    setMounted(true)
    if (typeof window === "undefined") return
    setCanHover(window.matchMedia("(hover: hover)").matches)
    setReducedMotion(
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
  }, [])

  const rotate =
    mounted && !reducedMotion && (canHover ? hovering : inView)

  useEffect(() => {
    if (images.length <= 1 || !rotate) {
      if (!rotate) setIndex(0)
      return
    }
    // Primer cambio casi instantáneo, el resto al intervalo normal
    const first = setTimeout(
      () => {
        setIndex((i) => (i + 1) % images.length)
      },
      canHover ? ROTATE_FIRST_MS : ROTATE_MOBILE_MS
    )
    const id = setInterval(
      () => {
        setIndex((i) => (i + 1) % images.length)
      },
      canHover ? ROTATE_MS : ROTATE_MOBILE_MS
    )
    return () => {
      clearTimeout(first)
      clearInterval(id)
    }
  }, [images.length, rotate, canHover])

  if (images.length === 0) {
    return (
      <div className="w-full h-full absolute inset-0 flex items-center justify-center">
        <PlaceholderImage size={24} />
      </div>
    )
  }

  return (
    <div
      ref={ref}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      className="absolute inset-0"
      aria-hidden={images.length > 1}
    >
      {images.map((src, i) => (
        <Image
          key={`${src}-${i}`}
          src={src}
          alt={i === 0 ? "Thumbnail" : ""}
          className={clx(
            "absolute inset-0 object-cover object-center transition-opacity duration-500 ease-in-out",
            i === index ? "opacity-100" : "opacity-0"
          )}
          draggable={false}
          quality={50}
          sizes="(max-width: 576px) 280px, (max-width: 768px) 360px, (max-width: 992px) 480px, 800px"
          fill
          priority={i === 0}
        />
      ))}
      {images.length > 1 && rotate && (
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5">
          {images.map((_, i) => (
            <span
              key={i}
              className={clx(
                "h-1 rounded-full transition-all duration-300",
                i === index ? "w-4 bg-black/50" : "w-1 bg-black/20"
              )}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default HoverGallery
