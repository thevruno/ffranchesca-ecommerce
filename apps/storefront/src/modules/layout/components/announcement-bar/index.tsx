"use client"

import { useEffect, useState } from "react"
import CmsIcon from "@modules/common/components/cms-icon"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import X from "@modules/common/icons/x"
import { SiteMessage } from "@lib/data/site-messages"

const ROTATE_MS = 3000
const DISMISSED_KEY = "announcement-bar-dismissed"

/**
 * Barra superior de anuncios (Admin → Contenidos).
 * Desktop: items fijos. Mobile: carousel automático de 1 item centrado,
 * infinito cada 3s, con X para cerrar (persiste en la sesión).
 * Se va con el scroll. Sin items, no renderiza.
 */
const AnnouncementBar = ({ items }: { items: SiteMessage[] }) => {
  const visible = items.filter((i) => i.is_active).slice(0, 3)
  const [index, setIndex] = useState(0)
  const [dismissed, setDismissed] = useState(false)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    try {
      if (sessionStorage.getItem(DISMISSED_KEY) === "1") {
        setDismissed(true)
      }
    } catch {}
  }, [])

  useEffect(() => {
    if (visible.length <= 1 || paused || dismissed) {
      return
    }
    const id = setInterval(() => {
      setIndex((i) => (i + 1) % visible.length)
    }, ROTATE_MS)
    return () => clearInterval(id)
  }, [visible.length, paused, dismissed])

  if (visible.length === 0 || dismissed) {
    return null
  }

  const dismiss = () => {
    setDismissed(true)
    try {
      sessionStorage.setItem(DISMISSED_KEY, "1")
    } catch {}
  }

  const renderItem = (item: SiteMessage) => {
    const content = (
      <>
        <CmsIcon icon={item.icon} className="shrink-0" />
        <span className="whitespace-nowrap">{item.title}</span>
      </>
    )
    return item.link ? (
      <LocalizedClientLink
        key={item.id}
        href={item.link}
        className="flex items-center gap-x-2 hover:opacity-80 transition-opacity"
        data-testid="announcement-link"
      >
        {content}
      </LocalizedClientLink>
    ) : (
      <span
        key={item.id}
        className="flex items-center gap-x-2"
        data-testid="announcement-item"
      >
        {content}
      </span>
    )
  }

  return (
    <div className="bg-ui-fg-base text-white" data-testid="announcement-bar">
      {/* Desktop: fila fija */}
      <div className="content-container hidden small:flex items-center gap-x-8 py-2 justify-center txt-xsmall-plus text-small-regular">
        {visible.map(renderItem)}
      </div>
      {/* Mobile: carousel automático */}
      <div
        className="content-container small:hidden flex items-center justify-center py-2 txt-xsmall-plus text-small-regular relative"
        onTouchStart={() => setPaused(true)}
        onTouchEnd={() => setPaused(false)}
        data-testid="announcement-carousel"
      >
        <div className="flex-1 flex justify-center overflow-hidden" aria-live="polite">
          {visible.map((item, i) => (
            <div
              key={item.id}
              className={
                i === index
                  ? "flex justify-center transition-opacity duration-500 opacity-100"
                  : "hidden"
              }
            >
              {renderItem(item)}
            </div>
          ))}
        </div>
        <button
          onClick={dismiss}
          aria-label="Cerrar anuncios"
          data-testid="announcement-close"
          className="absolute right-4 opacity-70 hover:opacity-100"
        >
          <X />
        </button>
      </div>
    </div>
  )
}

export default AnnouncementBar
