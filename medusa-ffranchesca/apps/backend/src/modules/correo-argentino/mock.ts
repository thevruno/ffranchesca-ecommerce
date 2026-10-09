/**
 * Configuración central del modo mock de Correo Argentino.
 *
 * Para clonar esta tienda: copiar `.env.template` → `.env` y ajustar valores.
 * - Desarrollo sin credenciales MiCorreo: `CORREO_ARGENTINO_MOCK=true`
 * - Producción / TEST real: `CORREO_ARGENTINO_MOCK=false` + las 4 credenciales.
 *
 * Tarifas mock opcionales (centavos de ARS):
 * - CORREO_ARGENTINO_MOCK_RATE_DOMICILIO (default 0)
 * - CORREO_ARGENTINO_MOCK_RATE_SUCURSAL (default 0)
 */

export function isCorreoMockEnabled(options?: { mock?: boolean }): boolean {
  if (typeof options?.mock === "boolean") return options.mock
  return process.env.CORREO_ARGENTINO_MOCK === "true"
}

/** Tarifa mock en centavos. `sucursal=true` para envío a sucursal. */
export function getMockRateCents(sucursal: boolean): number {
  const raw = sucursal
    ? process.env.CORREO_ARGENTINO_MOCK_RATE_SUCURSAL
    : process.env.CORREO_ARGENTINO_MOCK_RATE_DOMICILIO
  const parsed = Number.parseInt(raw || "", 10)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0
}
