"use client"

import { SearchSuggestion } from "@lib/data/search"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

type SearchResultsProps = {
  loading: boolean
  results: SearchSuggestion[]
  searched: boolean
  query: string
  onNavigate: () => void
}

/** Lista de sugerencias en vivo (desktop + mobile). */
const SearchResults = ({
  loading,
  results,
  searched,
  query,
  onNavigate,
}: SearchResultsProps) => {
  const trimmed = query.trim()

  return (
    <div data-testid="search-results">
      {loading && results.length === 0 ? (
        <p className="px-3 py-4 text-ui-fg-subtle txt-small">Buscando…</p>
      ) : results.length > 0 ? (
        <>
          <ul className="flex flex-col">
            {results.map((r) => (
              <li key={r.id}>
                <LocalizedClientLink
                  href={`/productos/${r.handle}`}
                  onClick={onNavigate}
                  data-testid="search-result-link"
                  className="flex items-center gap-3 px-2 py-2 rounded-rounded hover:bg-ui-bg-base-hover"
                >
                  {r.thumbnail ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={r.thumbnail}
                      alt={r.title}
                      className="w-12 h-12 object-cover rounded-rounded shrink-0 bg-ui-bg-subtle"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-rounded shrink-0 bg-ui-bg-subtle" />
                  )}
                  <span className="flex flex-col min-w-0">
                    <span className="truncate txt-small-plus text-ui-fg-base">
                      {r.title}
                    </span>
                    {r.price && (
                      <span className="txt-small text-ui-fg-subtle">
                        {r.price}
                      </span>
                    )}
                  </span>
                </LocalizedClientLink>
              </li>
            ))}
          </ul>
          <LocalizedClientLink
            href={`/store?q=${encodeURIComponent(trimmed)}`}
            onClick={onNavigate}
            data-testid="search-view-all"
            className="block text-center txt-small-plus text-ui-fg-base hover:text-ui-fg-subtle px-3 py-2.5 mt-1 border-t border-ui-border-base"
          >
            Ver todos los resultados
          </LocalizedClientLink>
        </>
      ) : (
        searched && (
          <p
            className="px-3 py-4 text-ui-fg-subtle txt-small"
            data-testid="search-no-results"
          >
            Sin resultados para &ldquo;{trimmed}&rdquo;
          </p>
        )
      )}
    </div>
  )
}

export default SearchResults
