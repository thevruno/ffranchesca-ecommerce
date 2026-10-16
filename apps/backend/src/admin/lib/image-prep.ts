/**
 * Preparación de logos en el navegador (cero dependencias).
 * Flujo: detectar fondo → si es plano, quitarlo → recortar márgenes muertos.
 * Todo corre en canvas local: rápido, gratis y sin mandar la imagen a terceros.
 */

export type BackgroundKind = "flat" | "transparent" | "complex"

export type PreparedLogo = {
  /** PNG procesado listo para subir. */
  blob: Blob
  /** Preview (data URL) del PNG procesado. */
  dataUrl: string
  background: BackgroundKind
  /** Dimensiones finales tras recorte. */
  width: number
  height: number
}

/** Lado máximo: acota memoria sin perder calidad visible en un header. */
const MAX_SIDE = 1600
/** Rampa alfa del chroma-key (distancia euclídea RGB al fondo). */
const T0 = 25
const T1 = 60
/** Umbral de "borde uniforme" para declarar fondo plano. */
const FLAT_TOLERANCE = 18
/** Alfa mínimo para considerar un píxel como contenido en el recorte. */
const TRIM_ALPHA = 8

const loadImage = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error("No se pudo leer la imagen"))
    img.src = src
  })

const toCanvas = (img: HTMLImageElement): HTMLCanvasElement => {
  const scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height))
  const canvas = document.createElement("canvas")
  canvas.width = Math.max(1, Math.round(img.width * scale))
  canvas.height = Math.max(1, Math.round(img.height * scale))
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  return canvas
}

type Rgb = [number, number, number]

const median = (values: number[]): number => {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)]
}

/** Color mediano + distancia media de los píxeles del borde. */
const sampleBorder = (
  data: Uint8ClampedArray,
  w: number,
  h: number
): { bg: Rgb; meanDist: number } => {
  const rs: number[] = []
  const gs: number[] = []
  const bs: number[] = []
  const push = (x: number, y: number) => {
    const i = (y * w + x) * 4
    rs.push(data[i])
    gs.push(data[i + 1])
    bs.push(data[i + 2])
  }
  // Muestreo cada 2px: suficiente y rápido.
  for (let x = 0; x < w; x += 2) {
    push(x, 0)
    push(x, h - 1)
  }
  for (let y = 0; y < h; y += 2) {
    push(0, y)
    push(w - 1, y)
  }
  const bg: Rgb = [median(rs), median(gs), median(bs)]
  let sum = 0
  for (let k = 0; k < rs.length; k++) {
    sum += Math.hypot(rs[k] - bg[0], gs[k] - bg[1], bs[k] - bg[2])
  }
  return { bg, meanDist: sum / rs.length }
}

/** Quita el fondo plano con rampa suave (conserva bordes antialiased). */
const keyOutFlat = (
  canvas: HTMLCanvasElement,
  bg: Rgb
): HTMLCanvasElement => {
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const d = img.data
  for (let i = 0; i < d.length; i += 4) {
    const dist = Math.hypot(d[i] - bg[0], d[i + 1] - bg[1], d[i + 2] - bg[2])
    const alpha = Math.min(1, Math.max(0, (dist - T0) / (T1 - T0)))
    d[i + 3] = Math.round(d[i + 3] * alpha)
  }
  ctx.putImageData(img, 0, 0)
  return canvas
}

/** Recorta filas/columnas vacías (alfa < TRIM_ALPHA). */
const trimCanvas = (canvas: HTMLCanvasElement): HTMLCanvasElement => {
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!
  const { width: w, height: h } = canvas
  const d = ctx.getImageData(0, 0, w, h).data
  let top = h
  let bottom = -1
  let left = w
  let right = -1
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] >= TRIM_ALPHA) {
        if (y < top) top = y
        if (y > bottom) bottom = y
        if (x < left) left = x
        if (x > right) right = x
      }
    }
  }
  // Sin contenido: devolver tal cual.
  if (bottom < 0) return canvas
  const pad = 2
  top = Math.max(0, top - pad)
  left = Math.max(0, left - pad)
  bottom = Math.min(h - 1, bottom + pad)
  right = Math.min(w - 1, right + pad)
  const out = document.createElement("canvas")
  out.width = right - left + 1
  out.height = bottom - top + 1
  out.getContext("2d")!.drawImage(canvas, left, top, out.width, out.height, 0, 0, out.width, out.height)
  return out
}

const canvasToBlob = (canvas: HTMLCanvasElement): Promise<Blob> =>
  new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("No se pudo exportar PNG"))),
      "image/png"
    )
  )

/**
 * Prepara un archivo de logo: detecta fondo, lo quita si es plano
 * y recorta márgenes muertos. Nunca lanza errores crípticos.
 */
export async function prepareLogo(file: File): Promise<PreparedLogo> {
  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await loadImage(objectUrl)
    let canvas = toCanvas(img)

    const ctx = canvas.getContext("2d", { willReadFrequently: true })!
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data

    // ¿Ya trae transparencia útil? → saltar el keying.
    let transparentPx = 0
    const total = canvas.width * canvas.height
    for (let i = 3; i < data.length; i += 16) {
      if (data[i] < 128) transparentPx++
    }
    const transparentRatio = (transparentPx * 4) / total

    let background: BackgroundKind
    if (transparentRatio > 0.05) {
      background = "transparent"
    } else {
      const { bg, meanDist } = sampleBorder(data, canvas.width, canvas.height)
      if (meanDist <= FLAT_TOLERANCE) {
        background = "flat"
        canvas = keyOutFlat(canvas, bg)
      } else {
        background = "complex"
      }
    }

    const trimmed = trimCanvas(canvas)
    const blob = await canvasToBlob(trimmed)
    const dataUrl = await new Promise<string>((resolve) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.readAsDataURL(blob)
    })
    return {
      blob,
      dataUrl,
      background,
      width: trimmed.width,
      height: trimmed.height,
    }
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}
