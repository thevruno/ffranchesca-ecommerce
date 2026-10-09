/**
 * Anillo de Circunvalación de Córdoba Capital (aproximación, [lng, lat]).
 * V1 conservadora: si un punto da dentro, está dentro con seguridad.
 * Calibrar con direcciones reales conocidas (ver plan en AGENTS.md).
 */
const RING: [number, number][] = [
  [-64.252, -31.41],
  [-64.248, -31.38],
  [-64.225, -31.35],
  [-64.185, -31.343],
  [-64.15, -31.345],
  [-64.12, -31.355],
  [-64.1, -31.385],
  [-64.1, -31.42],
  [-64.12, -31.452],
  [-64.155, -31.472],
  [-64.2, -31.475],
  [-64.232, -31.458],
  [-64.248, -31.435],
]

/** Ray-casting: true si [lng, lat] está dentro del polígono. */
export function isInsideRing(lng: number, lat: number): boolean {
  let inside = false
  for (let i = 0, j = RING.length - 1; i < RING.length; j = i++) {
    const [xi, yi] = RING[i]
    const [xj, yj] = RING[j]
    if (
      yi > lat !== yj > lat &&
      lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi
    ) {
      inside = !inside
    }
  }
  return inside
}
