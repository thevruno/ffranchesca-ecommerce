import { ExecArgs } from "@medusajs/framework/types"
import { CMS_MODULE } from "../modules/cms"

/**
 * Contenidos iniciales del storefront (ficha de producto + barra superior).
 * Idempotente: solo siembra si el slot está vacío.
 */
const SHIPPING_BLOCKS = [
  {
    title: "Entrega rápida",
    body: "Enviamos a todo el país por Correo Argentino: a domicilio o a sucursal. Los tiempos dependen de tu localidad y los ves al finalizar la compra.",
    icon: "truck",
    rank: 0,
  },
  {
    title: "Cambios simples",
    body: "¿El talle no te quedó bien? Sin problema: lo cambiamos por otro talle o producto.",
    icon: "refresh",
    rank: 1,
  },
  {
    title: "Devoluciones simples",
    body: "Devolvé tu producto y te reintegramos el dinero. Sin preguntas incómodas: queremos que tu cambio sea lo más simple posible.",
    icon: "back",
    rank: 2,
  },
]

const ANNOUNCEMENTS = [
  {
    title: "3 y 6 cuotas sin interés",
    body: null,
    icon: "card",
    link: null,
    rank: 0,
  },
  {
    title: "Envío gratis desde $80.000",
    body: null,
    icon: "truck",
    link: null,
    rank: 1,
  },
  {
    title: "Escribinos por WhatsApp",
    body: null,
    icon: "chat",
    link: null,
    rank: 2,
  },
]

export default async function seedSiteMessages({ container }: ExecArgs) {
  const logger = container.resolve("logger")
  const cms = container.resolve(CMS_MODULE) as any

  for (const [slot, items] of [
    ["product-shipping", SHIPPING_BLOCKS],
    ["announcement", ANNOUNCEMENTS],
  ] as const) {
    const existing = await cms
      .listSiteMessages({ slot })
      .catch(() => [])
    if ((existing as any[])?.length) {
      logger.info(`Site messages already seeded (${slot})`)
      continue
    }
    await cms.createSiteMessages(
      items.map((item) => ({ ...item, slot, is_active: true }))
    )
    logger.info(`Site messages seeded (${slot})`)
  }
}
