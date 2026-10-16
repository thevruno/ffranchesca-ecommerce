import { Metadata } from "next"

import { getBrand } from "@lib/data/brand"
import { getHomeSections } from "@lib/data/home"
import { getRegion } from "@lib/data/regions"
import HomeSections from "@modules/home/templates/home-sections"

export async function generateMetadata(): Promise<Metadata> {
  const { store_name } = await getBrand().catch(() => ({
    store_name: "FFRANCHESCA",
  }))
  return {
    title: `${store_name} - Tienda Online`,
    description: `${store_name}: lencería que se adapta a vos.`,
  }
}

export default async function Home(props: {
  params: Promise<{ countryCode: string }>
}) {
  const params = await props.params

  const { countryCode } = params

  const [region, sections] = await Promise.all([
    getRegion(countryCode),
    getHomeSections(),
  ])

  if (!region) {
    return null
  }

  const hasActiveSections = sections && sections.filter((s) => s.is_active).length > 0

  return (
    <>
      {hasActiveSections ? (
        <HomeSections sections={sections} region={region} countryCode={countryCode} />
      ) : (
        // Fallback to legacy hero + rails when no CMS sections yet
        <>
          <HomeSections
            sections={[
              {
                id: "fallback-hero",
                type: "hero",
                title: "Descubrí tu estilo",
                subtitle: "Colección pensada para el día a día. Calidad, comodidad y diseño.",
                images: null,
                image_url: null,
                cta_text: "Ver todos los productos",
                cta_link: "/tienda",
                is_active: true,
                rank: 0,
              } as any,
            ]}
            region={region}
            countryCode={countryCode}
          />
        </>
      )}
    </>
  )
}
