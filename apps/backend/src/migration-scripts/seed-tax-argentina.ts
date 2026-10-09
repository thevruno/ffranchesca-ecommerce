import { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { createTaxRatesWorkflow } from "@medusajs/medusa/core-flows"

/**
 * IVA 21% para Argentina (idempotente):
 * - Tasa "IVA 21%" (default) en la tax region de AR.
 * - Precios con IVA incluido para la región Argentina y moneda ARS.
 * Los precios cargados NO cambian: $15.000 siguen $15.000 (neto $12.396).
 */
export default async function seedTaxArgentina({ container }: ExecArgs) {
  const logger = container.resolve("logger")
  const taxModule = container.resolve(Modules.TAX)
  const pricingModule = container.resolve(Modules.PRICING)
  const regionModule = container.resolve(Modules.REGION)

  const regions = await regionModule.listRegions({})
  const region =
    regions.find((r: any) =>
      r.countries?.some((c: any) => c.iso_2 === "ar")
    ) || regions.find((r: any) => r.currency_code === "ars")
  if (!region) {
    logger.error("No se encontró la región Argentina")
    return
  }

  const taxRegions = await taxModule.listTaxRegions({ country_code: "ar" })
  const taxRegion = taxRegions[0]
  if (!taxRegion) {
    logger.error("No existe tax region para AR (correr seed:argentina)")
    return
  }

  const existingRates = await taxModule.listTaxRates({
    tax_region_id: taxRegion.id,
  })
  if (!existingRates.length) {
    await createTaxRatesWorkflow(container).run({
      input: [
        {
          tax_region_id: taxRegion.id,
          code: "IVA",
          name: "IVA 21%",
          rate: 21,
          is_default: true,
        },
      ],
    })
    logger.info("Tasa IVA 21% creada (default, región AR)")
  } else {
    logger.info(
      `Tax rates existentes: ${existingRates
        .map((r: any) => `${r.code} ${r.rate}%`)
        .join(", ")}`
    )
  }

  for (const pref of [
    { attribute: "region_id", value: region.id },
    { attribute: "currency_code", value: "ars" },
  ]) {
    const existing = await pricingModule.listPricePreferences(pref)
    if (!existing.length) {
      await pricingModule.createPricePreferences({
        ...pref,
        is_tax_inclusive: true,
      })
      logger.info(
        `Preferencia tax-inclusive creada: ${pref.attribute}=${pref.value}`
      )
    } else if (!existing[0].is_tax_inclusive) {
      await pricingModule.updatePricePreferences(existing[0].id, {
        is_tax_inclusive: true,
      })
      logger.info(`Preferencia tax-inclusive activada: ${pref.attribute}`)
    } else {
      logger.info(`Preferencia ya inclusiva: ${pref.attribute}`)
    }
  }
}
