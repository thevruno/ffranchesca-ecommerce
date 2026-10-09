"use client"

import { CheckCircleSolid } from "@medusajs/icons"
import { useEffect, useRef, useState } from "react"

/** Botón copiar con feedback animado ("¡Copiado!" 2s y vuelve). */
const CopyButton = ({ value }: { value: string }) => {
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (timer.current) {
        clearTimeout(timer.current)
      }
    }
  }, [])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
    } catch {}
    setCopied(true)
    if (timer.current) {
      clearTimeout(timer.current)
    }
    timer.current = setTimeout(() => setCopied(false), 2000)
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="ml-2 text-ui-fg-interactive underline text-xs hover:text-ui-fg-interactive-hover transition-colors min-w-[64px] text-left"
    >
      <span
        key={copied ? "copied" : "copy"}
        className="copy-pop inline-flex items-center gap-x-1"
      >
        {copied && <CheckCircleSolid className="w-3.5 h-3.5" />}
        {copied ? "¡Copiado!" : "Copiar"}
      </span>
    </button>
  )
}

export default CopyButton
