import { ExecArgs } from "@medusajs/framework/types"
import { CMS_MODULE } from "../modules/cms"

/**
 * One-shot (idempotente): reescribe los cta_link del hero guardados
 * con rutas en inglés a sus equivalentes en español.
 * 2026-10: renombre de slugs del storefront (/store → /tienda, etc.).
 */
const REPLACEMENTS: [RegExp, string][] = [
  [/^\/store(\?|\/|$)/, "/tienda$1"],
  [/^\/collections\//, "/colecciones/"],
  [/^\/categories\//, "/categorias/"],
]

export default async function migrateSpanishRoutes({ container }: ExecArgs) {
  const logger = container.resolve("logger")
  const cms = container.resolve(CMS_MODULE) as any

  const sections = (await cms
    .listHomeSections({ type: "hero" })
    .catch(() => [])) as any[]
  let updated = 0
  for (const s of sections) {
    if (!s?.cta_link) continue
    let link = s.cta_link as string
    for (const [re, to] of REPLACEMENTS) link = link.replace(re, to)
    if (link !== s.cta_link) {
      await cms.updateHomeSections({ id: s.id, cta_link: link })
      logger.info(`cta_link migrado: ${s.cta_link} → ${link}`)
      updated++
    }
  }
  logger.info(
    updated === 0 ? "Sin cta_link para migrar" : `${updated} cta_link migrados`
  )
}
