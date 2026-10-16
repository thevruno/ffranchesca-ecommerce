"use client"

import { Button, Heading, Text } from "@modules/common/components/ui"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import Image from "next/image"
import { useEffect, useState } from "react"

type HeroProps = {
  title?: string | null
  subtitle?: string | null
  images?: string[] | null
  imageUrl?: string | null
  ctaText?: string | null
  ctaLink?: string | null
}

const Hero = ({ title, subtitle, images, imageUrl, ctaText, ctaLink }: HeroProps) => {
  const fallbackTitle = title || "Descubrí tu estilo"
  const fallbackSubtitle =
    subtitle || "Colección pensada para el día a día. Calidad, comodidad y diseño."
  const cta = ctaText || "Ver todos los productos"
  const link = ctaLink || "/tienda"

  const allImages = (() => {
    if (images && images.length > 0) return images.filter(Boolean)
    if (imageUrl) return [imageUrl]
    return []
  })()

  const [current, setCurrent] = useState(0)

  useEffect(() => {
    if (allImages.length <= 1) return
    const id = setInterval(() => {
      setCurrent((c) => (c + 1) % allImages.length)
    }, 4500)
    return () => clearInterval(id)
  }, [allImages.length])

  // No images fallback: subtle pattern
  const hasImages = allImages.length > 0

  return (
    <section className="w-full border-b border-ui-border-base bg-ui-bg-base">
      <div className="content-container">
        <div className="flex flex-col small:flex-row items-center gap-8 small:gap-16 min-h-[calc(100vh-4rem)] py-10 small:py-0">
          {/* Left: Text */}
          <div className="flex-1 flex flex-col gap-6 small:pr-8 text-center small:text-left w-full">
            <div className="flex flex-col gap-3">
              <Heading
                level="h1"
                className="font-editorial text-[2.2rem] small:text-[3.4rem] large:text-[4rem] leading-[1.05] tracking-[-0.02em] text-ui-fg-base font-medium"
              >
                {fallbackTitle}
              </Heading>
              <Text className="txt-xlarge text-ui-fg-subtle max-w-[560px] mx-auto small:mx-0">
                {fallbackSubtitle}
              </Text>
            </div>

            <div className="mt-2">
              <LocalizedClientLink href={link}>
                <Button size="large" className="px-8 rounded-full h-12 text-base">
                  {cta}
                </Button>
              </LocalizedClientLink>
            </div>

            {allImages.length > 1 && (
              <div className="hidden small:flex gap-2 mt-4">
                {allImages.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrent(idx)}
                    aria-label={`Go to slide ${idx + 1}`}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      idx === current ? "w-8 bg-ui-fg-base" : "w-4 bg-ui-border-strong"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Right: Image / Carousel */}
          <div className="flex-1 w-full small:max-w-[620px]">
            <div className="relative w-full aspect-[4/3] small:aspect-[4/5] small:h-[calc(100vh-8rem)] small:max-h-[720px] overflow-hidden rounded-large bg-ui-bg-subtle shadow-elevation-card-rest border border-ui-border-base">
              {hasImages ? (
                <>
                  {allImages.map((src, idx) => (
                    <div
                      key={`${src}-${idx}`}
                      className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                        idx === current ? "opacity-100" : "opacity-0"
                      }`}
                    >
                      <Image
                        src={src}
                        alt={fallbackTitle}
                        fill
                        priority={idx === 0}
                        sizes="(max-width: 1024px) 100vw, 50vw"
                        className="object-cover"
                      />
                    </div>
                  ))}
                  {/* subtle gradient overlay for depth, not rectangular feel */}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-black/10 via-transparent to-white/10" />
                  {allImages.length > 1 && (
                    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 small:hidden flex gap-2 bg-white/80 backdrop-blur rounded-full px-3 py-1.5">
                      {allImages.map((_, idx) => (
                        <span
                          key={idx}
                          className={`h-1.5 rounded-full transition-all ${
                            idx === current ? "w-6 bg-black" : "w-3 bg-black/30"
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-ui-bg-subtle">
                  <div className="text-center p-8">
                    <div className="w-20 h-20 mx-auto rounded-full bg-ui-bg-base border flex items-center justify-center text-2xl">
                      ✦
                    </div>
                    <Text className="mt-3 text-ui-fg-subtle">Imagen hero</Text>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Hero
