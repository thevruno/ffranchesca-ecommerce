"use server"

import { getProductPrice } from "@lib/util/get-product-price"
import { listProducts } from "./products"

export type SearchSuggestion = {
  id: string
  title: string
  handle: string
  thumbnail: string | null
  price: string | null
}

const SUGGESTION_LIMIT = 6

export const searchProducts = async ({
  query,
  countryCode,
}: {
  query: string
  countryCode: string
}): Promise<SearchSuggestion[]> => {
  const trimmed = query.trim()

  if (!trimmed || !countryCode) {
    return []
  }

  try {
    const {
      response: { products },
    } = await listProducts({
      pageParam: 1,
      queryParams: { q: trimmed, limit: SUGGESTION_LIMIT },
      countryCode,
    })

    return products.map((p) => ({
      id: p.id,
      title: p.title,
      handle: p.handle,
      thumbnail: p.thumbnail ?? null,
      price: getProductPrice({ product: p }).cheapestPrice?.calculated_price ?? null,
    }))
  } catch {
    return []
  }
}
