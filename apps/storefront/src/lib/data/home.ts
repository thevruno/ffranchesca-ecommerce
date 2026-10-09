"use server"

import { sdk } from "@lib/config"
import { getAuthHeaders, getCacheOptions } from "./cookies"

export type HomeSection = {
  id: string
  handle?: string | null
  type: "hero" | "product_carousel"
  title?: string | null
  subtitle?: string | null
  image_url?: string | null
  images?: string[] | null
  cta_text?: string | null
  cta_link?: string | null
  configuration?: {
    source?: "latest" | "collection"
    collection_id?: string | null
    limit?: number
  } | null
  is_active: boolean
  rank: number
}

export const getHomeSections = async (): Promise<HomeSection[]> => {
  const headers = {
    ...(await getAuthHeaders()),
  }

  // No cache for home to reflect admin edits immediately; can be changed to revalidate:60 with tag invalidation later
  const next = {
    ...(await getCacheOptions("home")),
    revalidate: 0,
  }

  try {
    const { sections } = await sdk.client.fetch<{ sections: HomeSection[] }>(
      "/store/home",
      {
        method: "GET",
        headers,
        next,
        cache: "no-store",
      }
    )
    return sections || []
  } catch {
    return []
  }
}
