export type CorreoAgency = {
  code: string
  name: string
  city: string
  address: string
  postal_code: string
  phone: string
}

export const CORREO_PROVINCES: { code: string; label: string }[] = [
  { code: "X", label: "Córdoba" },
  { code: "C", label: "Ciudad Autónoma de Buenos Aires" },
  { code: "B", label: "Provincia de Buenos Aires" },
  { code: "S", label: "Santa Fe" },
  { code: "M", label: "Mendoza" },
  { code: "T", label: "Tucumán" },
  { code: "A", label: "Salta" },
  { code: "D", label: "San Luis" },
  { code: "E", label: "Entre Ríos" },
  { code: "F", label: "La Rioja" },
  { code: "G", label: "Santiago del Estero" },
  { code: "H", label: "Chaco" },
  { code: "J", label: "San Juan" },
  { code: "K", label: "Catamarca" },
  { code: "L", label: "La Pampa" },
  { code: "N", label: "Misiones" },
  { code: "P", label: "Formosa" },
  { code: "Q", label: "Neuquén" },
  { code: "R", label: "Río Negro" },
  { code: "U", label: "Chubut" },
  { code: "V", label: "Tierra del Fuego" },
  { code: "W", label: "Corrientes" },
  { code: "Y", label: "Jujuy" },
  { code: "Z", label: "Santa Cruz" },
]

export const isValidCorreoProvince = (code?: string | null) =>
  !!code && CORREO_PROVINCES.some((p) => p.code === code.toUpperCase())

export async function getCorreoAgencies(provinceCode: string): Promise<{
  agencies: CorreoAgency[]
  mock?: boolean
  message?: string
}> {
  const backendUrl =
    process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || "http://localhost:9000"
  const res = await fetch(
    `${backendUrl}/store/correo-agencies?province=${encodeURIComponent(
      provinceCode.toUpperCase()
    )}`,
    {
      method: "GET",
      headers: {
        "x-publishable-api-key":
          process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || "",
      },
      cache: "no-store",
    }
  )
  const data = await res.json().catch(() => ({}))
  return {
    agencies: Array.isArray(data.agencies) ? data.agencies : [],
    mock: data.mock === true,
    message: data.message,
  }
}
