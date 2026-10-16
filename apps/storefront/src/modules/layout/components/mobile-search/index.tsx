"use client"

import { useEffect, useRef, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { MagnifyingGlass, Spinner, XMark } from "@medusajs/icons"
import { SearchSuggestion, searchProducts } from "@lib/data/search"
import SearchResults from "@modules/layout/components/search-bar/search-results"

const DEBOUNCE_MS = 300

/**
 * Buscador mobile: lupita centrada que abre un overlay a pantalla
 * completa con fondo difuminado y resultados en vivo.
 */
const MobileSearch = () => {
  const router = useRouter()
  const { countryCode } = useParams()
  const inputRef = useRef<HTMLInputElement>(null)

  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<SearchSuggestion[]>([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)

  // Autofocus + bloqueo de scroll al abrir
  useEffect(() => {
    if (!open) return
    inputRef.current?.focus()
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = prev
    }
  }, [open ])

  // Debounce de sugerencias en vivo
  useEffect(() => {
    const trimmed = query.trim()

    if (!open || !trimmed) {
      setResults([])
      setSearched(false)
      setLoading(false)
      return
    }

    setLoading(true)
    const timer = setTimeout(async () => {
      const suggestions = await searchProducts({
        query: trimmed,
        countryCode: countryCode as string,
      })
      setResults(suggestions)
      setSearched(true)
      setLoading(false)
    }, DEBOUNCE_MS)

    return () => clearTimeout(timer)
  }, [query, open, countryCode])

  const close = () => {
    setOpen(false)
    setQuery("")
    setResults([])
    setSearched(false)
  }

  const goToResults = (value: string) => {
    const trimmed = value.trim()
    if (!trimmed) return
    router.push(`/${countryCode}/tienda?q=${encodeURIComponent(trimmed)}`)
    close()
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="Buscar productos"
        data-testid="mobile-search-toggle"
        className="flex items-center justify-center py-2 text-ui-fg-subtle hover:text-ui-fg-base transition-colors"
      >
        <MagnifyingGlass />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[70] bg-black/40 backdrop-blur-md"
          onClick={close}
          data-testid="mobile-search-overlay"
        >
          <div
            className="bg-ui-bg-base border-b border-ui-border-base shadow-elevation-modal px-4 pt-4 pb-3"
            onClick={(e) => e.stopPropagation()}
          >
            <form
              onSubmit={(e) => {
                e.preventDefault()
                goToResults(query)
              }}
              className="content-container flex items-center gap-x-3 !px-0"
            >
              <MagnifyingGlass className="shrink-0 text-ui-fg-muted" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    close()
                  }
                }}
                placeholder="Buscar productos…"
                aria-label="Buscar productos"
                data-testid="mobile-search-input"
                className="flex-1 bg-transparent outline-none placeholder:text-ui-fg-muted text-lg py-2"
              />
              {loading ? (
                <Spinner className="shrink-0 animate-spin text-ui-fg-muted" />
              ) : (
                <button
                  type="button"
                  onClick={close}
                  aria-label="Cerrar búsqueda"
                  data-testid="mobile-search-close"
                  className="shrink-0 w-9 h-9 rounded-full bg-ui-bg-subtle hover:bg-ui-bg-subtle-hover transition-colors flex items-center justify-center text-ui-fg-base"
                >
                  <XMark />
                </button>
              )}
            </form>
            {query.trim().length > 0 && (
              <div className="content-container !px-0 mt-2 max-h-[60vh] overflow-y-auto">
                <SearchResults
                  loading={loading}
                  results={results}
                  searched={searched}
                  query={query}
                  onNavigate={close}
                />
              </div>
            )}
          </div>
        </div>
      )}
    </>
  )
}

export default MobileSearch
