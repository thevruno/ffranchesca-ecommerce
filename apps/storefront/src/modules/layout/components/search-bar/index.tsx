"use client"

import { useEffect, useRef, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { MagnifyingGlass, MagnifyingGlassMini, Spinner, XMark } from "@medusajs/icons"
import { SearchSuggestion, searchProducts } from "@lib/data/search"
import { clx } from "@modules/common/components/ui"
import SearchResults from "./search-results"

const DEBOUNCE_MS = 300

const SearchBar = () => {
  const router = useRouter()
  const { countryCode } = useParams()
  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<SearchSuggestion[]>([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)

  // Autofocus al abrir
  useEffect(() => {
    if (open) {
      inputRef.current?.focus()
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

  // Cerrar al hacer click afuera
  useEffect(() => {
    if (!open) return

    const onPointerDown = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false)
      }
    }

    document.addEventListener("pointerdown", onPointerDown)
    return () => document.removeEventListener("pointerdown", onPointerDown)
  }, [open])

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

  const showDropdown = open && query.trim().length > 0

  return (
    <div
      ref={containerRef}
      className="relative h-full flex items-center"
      data-testid="nav-search"
    >
      {!open ? (
        <button
          onClick={() => setOpen(true)}
          aria-label="Buscar productos"
          data-testid="search-toggle"
          className="flex items-center gap-x-1.5 hover:text-ui-fg-base py-2"
        >
          <MagnifyingGlass />
          <span>Buscar</span>
        </button>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            goToResults(query)
          }}
          className="flex items-center gap-x-2"
        >
          <MagnifyingGlassMini className="shrink-0 text-ui-fg-muted" />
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
            data-testid="search-input"
            className={clx(
              "bg-transparent outline-none placeholder:text-ui-fg-muted txt-small py-2 transition-all duration-200",
              "w-40 small:w-52 focus:w-56 small:focus:w-64"
            )}
          />
          {loading ? (
            <Spinner className="shrink-0 animate-spin text-ui-fg-muted" />
          ) : (
            <button
              type="button"
              onClick={close}
              aria-label="Cerrar búsqueda"
              data-testid="search-close"
              className="shrink-0 hover:text-ui-fg-base text-ui-fg-muted"
            >
              <XMark />
            </button>
          )}
        </form>
      )}

      {showDropdown && (
        <div className="absolute top-full right-0 pt-2 z-50">
          <div className="bg-ui-bg-base border border-ui-border-base rounded-rounded shadow-elevation-card-rest w-72 small:w-80 max-h-[60vh] overflow-y-auto p-2">
            <SearchResults
              loading={loading}
              results={results}
              searched={searched}
              query={query}
              onNavigate={close}
            />
          </div>
        </div>
      )}
    </div>
  )
}

export default SearchBar
