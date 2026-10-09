import { HttpTypes } from "@medusajs/types"
import Hero from "@modules/home/components/hero"
import ProductCarousel from "@modules/home/components/product-carousel"
import { HomeSection } from "@lib/data/home"

type Props = {
  sections: HomeSection[]
  region: HttpTypes.StoreRegion
  countryCode: string
}

export default function HomeSections({ sections, region, countryCode }: Props) {
  if (!sections || sections.length === 0) return null

  const sorted = [...sections].sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0))

  return (
    <>
      {sorted.map((s) => {
        if (!s.is_active) return null
        if (s.type === "hero") {
          const images = (s.images as string[]) || (s.image_url ? [s.image_url] : [])
          return (
            <Hero
              key={s.id}
              title={s.title}
              subtitle={s.subtitle}
              images={images}
              imageUrl={s.image_url}
              ctaText={s.cta_text}
              ctaLink={s.cta_link}
            />
          )
        }
        if (s.type === "product_carousel") {
          return (
            <ProductCarousel
              key={s.id}
              title={s.title}
              subtitle={s.subtitle}
              configuration={s.configuration as any}
              region={region}
              countryCode={countryCode}
            />
          )
        }
        return null
      })}
    </>
  )
}
