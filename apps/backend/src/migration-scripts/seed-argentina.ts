import { MedusaContainer } from "@medusajs/framework"
import {
  ContainerRegistrationKeys,
  ModuleRegistrationName,
  Modules,
  ProductStatus,
} from "@medusajs/framework/utils"
import {
  createApiKeysWorkflow,
  createProductCategoriesWorkflow,
  createProductOptionsWorkflow,
  createProductsWorkflow,
  createRegionsWorkflow,
  createSalesChannelsWorkflow,
  createShippingOptionsWorkflow,
  createShippingProfilesWorkflow,
  createStockLocationsWorkflow,
  createStoresWorkflow,
  createTaxRegionsWorkflow,
  createInventoryLevelsWorkflow,
  linkSalesChannelsToApiKeyWorkflow,
  linkSalesChannelsToStockLocationWorkflow,
} from "@medusajs/medusa/core-flows"

export default async function seed_argentina({
  container,
}: {
  container: MedusaContainer
}) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const link = container.resolve(ContainerRegistrationKeys.LINK)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const fulfillmentModuleService = container.resolve(
    ModuleRegistrationName.FULFILLMENT
  )

  const country = "ar"

  logger.info("Seeding store data...")
  const {
    result: [defaultSalesChannel],
  } = await createSalesChannelsWorkflow(container).run({
    input: {
      salesChannelsData: [
        {
          name: "Default Sales Channel",
          description: "Canal de ventas principal",
        },
      ],
    },
  })

  const {
    result: [publishableApiKey],
  } = await createApiKeysWorkflow(container).run({
    input: {
      api_keys: [
        {
          title: "Default Publishable API Key",
          type: "publishable",
          created_by: "",
        },
      ],
    },
  })

  await linkSalesChannelsToApiKeyWorkflow(container).run({
    input: {
      id: publishableApiKey.id,
      add: [defaultSalesChannel.id],
    },
  })

  const {
    result: [store],
  } = await createStoresWorkflow(container).run({
    input: {
      stores: [
        {
          name: "Default Store",
          supported_currencies: [
            {
              currency_code: "ars",
              is_default: true,
            },
          ],
          default_sales_channel_id: defaultSalesChannel.id,
        },
      ],
    },
  })

  logger.info("Seeding region data...")
  const { result: regionResult } = await createRegionsWorkflow(container).run({
    input: {
      regions: [
        {
          name: "Argentina",
          currency_code: "ars",
          countries: [country],
          payment_providers: [
            "pp_bank_transfer_bank-transfer",
            "pp_mercadopago_pro_checkout-pro",
            "pp_manual_pickup_manual-pickup",
          ],
        },
      ],
    },
  })
  const region = regionResult[0]
  logger.info("Finished seeding regions.")

  logger.info("Seeding tax regions...")
  await createTaxRegionsWorkflow(container).run({
    input: [
      {
        country_code: country,
        provider_id: "tp_system",
      },
    ],
  })
  logger.info("Finished seeding tax regions.")

  logger.info("Seeding stock location data...")
  const { result: stockLocationResult } = await createStockLocationsWorkflow(
    container
  ).run({
    input: {
      locations: [
        {
          name: "Deposito Cordoba",
          address: {
            city: "Cordoba",
            country_code: "AR",
            address_1: "Direccion pendiente",
            postal_code: "5000",
          },
        },
      ],
    },
  })
  const stockLocation = stockLocationResult[0]

  await link.create({
    [Modules.STOCK_LOCATION]: {
      stock_location_id: stockLocation.id,
    },
    [Modules.FULFILLMENT]: {
      fulfillment_provider_id: "manual_manual",
    },
  })

  logger.info("Seeding fulfillment data...")
  const { data: shippingProfileResult } = await query.graph({
    entity: "shipping_profile",
    fields: ["id"],
  })
  const shippingProfile = shippingProfileResult[0]

  const fulfillmentSet = await fulfillmentModuleService.createFulfillmentSets({
    name: "Envios Argentina",
    type: "shipping",
    service_zones: [
      {
        name: "Argentina",
        geo_zones: [
          {
            country_code: country,
            type: "country",
          },
        ],
      },
    ],
  })

  await link.create({
    [Modules.STOCK_LOCATION]: {
      stock_location_id: stockLocation.id,
    },
    [Modules.FULFILLMENT]: {
      fulfillment_set_id: fulfillmentSet.id,
    },
  })

  await createShippingOptionsWorkflow(container).run({
    input: [
      {
        name: "Envio a domicilio",
        price_type: "flat",
        provider_id: "manual_manual",
        service_zone_id: fulfillmentSet.service_zones[0].id,
        shipping_profile_id: shippingProfile.id,
        type: {
          label: "Domicilio",
          description: "Envio a domicilio via Correo Argentino.",
          code: "domicilio",
        },
        prices: [
          {
            currency_code: "ars",
            amount: 3500,
          },
        ],
        rules: [
          {
            attribute: "enabled_in_store",
            value: "true",
            operator: "eq",
          },
          {
            attribute: "is_return",
            value: "false",
            operator: "eq",
          },
        ],
      },
      {
        name: "Envio a sucursal",
        price_type: "flat",
        provider_id: "manual_manual",
        service_zone_id: fulfillmentSet.service_zones[0].id,
        shipping_profile_id: shippingProfile.id,
        type: {
          label: "Sucursal",
          description: "Retiro en sucursal de Correo Argentino.",
          code: "sucursal",
        },
        prices: [
          {
            currency_code: "ars",
            amount: 2500,
          },
        ],
        rules: [
          {
            attribute: "enabled_in_store",
            value: "true",
            operator: "eq",
          },
          {
            attribute: "is_return",
            value: "false",
            operator: "eq",
          },
        ],
      },
    ],
  })
  logger.info("Finished seeding fulfillment data.")

  await linkSalesChannelsToStockLocationWorkflow(container).run({
    input: {
      id: stockLocation.id,
      add: [defaultSalesChannel.id],
    },
  })
  logger.info("Finished seeding stock location data.")

  logger.info("Seeding product data...")

  const { result: categoryResult } = await createProductCategoriesWorkflow(
    container
  ).run({
    input: {
      product_categories: [
        {
          name: "Remeras",
          is_active: true,
        },
        {
          name: "Buzos",
          is_active: true,
        },
        {
          name: "Pantalones",
          is_active: true,
        },
        {
          name: "Merch",
          is_active: true,
        },
      ],
    },
  })

  const { result: productOptionsResult } = await createProductOptionsWorkflow(
    container
  ).run({
    input: {
      product_options: [
        {
          title: "Talle",
          values: ["S", "M", "L", "XL"],
        },
        {
          title: "Color",
          values: ["Negro", "Blanco"],
        },
      ],
    },
  })
  const sizeOption = productOptionsResult.find((o) => o.title === "Talle")!
  const colorOption = productOptionsResult.find((o) => o.title === "Color")!

  await createProductsWorkflow(container).run({
    input: {
      products: [
        {
          title: "Remera Basica",
          category_ids: [
            categoryResult.find((cat) => cat.name === "Remeras")!.id,
          ],
          description:
            "Remera de algodon basica. Comoda para el dia a dia.",
          handle: "remera-basica",
          weight: 200,
          status: ProductStatus.PUBLISHED,
          shipping_profile_id: shippingProfile.id,
          images: [
            {
              url: "https://medusa-public-images.s3.eu-west-1.amazonaws.com/tee-black-front.png",
            },
            {
              url: "https://medusa-public-images.s3.eu-west-1.amazonaws.com/tee-black-back.png",
            },
          ],
          options: [
            { id: sizeOption.id },
            { id: colorOption.id },
          ],
          variants: [
            {
              title: "S / Negro",
              sku: "REMERA-S-NEGRO",
              options: {
                Talle: "S",
                Color: "Negro",
              },
              prices: [
                {
                  amount: 15000,
                  currency_code: "ars",
                },
              ],
            },
            {
              title: "S / Blanco",
              sku: "REMERA-S-BLANCO",
              options: {
                Talle: "S",
                Color: "Blanco",
              },
              prices: [
                {
                  amount: 15000,
                  currency_code: "ars",
                },
              ],
            },
            {
              title: "M / Negro",
              sku: "REMERA-M-NEGRO",
              options: {
                Talle: "M",
                Color: "Negro",
              },
              prices: [
                {
                  amount: 15000,
                  currency_code: "ars",
                },
              ],
            },
            {
              title: "M / Blanco",
              sku: "REMERA-M-BLANCO",
              options: {
                Talle: "M",
                Color: "Blanco",
              },
              prices: [
                {
                  amount: 15000,
                  currency_code: "ars",
                },
              ],
            },
            {
              title: "L / Negro",
              sku: "REMERA-L-NEGRO",
              options: {
                Talle: "L",
                Color: "Negro",
              },
              prices: [
                {
                  amount: 15000,
                  currency_code: "ars",
                },
              ],
            },
            {
              title: "L / Blanco",
              sku: "REMERA-L-BLANCO",
              options: {
                Talle: "L",
                Color: "Blanco",
              },
              prices: [
                {
                  amount: 15000,
                  currency_code: "ars",
                },
              ],
            },
            {
              title: "XL / Negro",
              sku: "REMERA-XL-NEGRO",
              options: {
                Talle: "XL",
                Color: "Negro",
              },
              prices: [
                {
                  amount: 15000,
                  currency_code: "ars",
                },
              ],
            },
            {
              title: "XL / Blanco",
              sku: "REMERA-XL-BLANCO",
              options: {
                Talle: "XL",
                Color: "Blanco",
              },
              prices: [
                {
                  amount: 15000,
                  currency_code: "ars",
                },
              ],
            },
          ],
          sales_channels: [
            {
              id: defaultSalesChannel.id,
            },
          ],
        },
        {
          title: "Buzo Basico",
          category_ids: [
            categoryResult.find((cat) => cat.name === "Buzos")!.id,
          ],
          description:
            "Buzo de algodon. Ideal para los dias frescos.",
          handle: "buzo-basico",
          weight: 500,
          status: ProductStatus.PUBLISHED,
          shipping_profile_id: shippingProfile.id,
          images: [
            {
              url: "https://medusa-public-images.s3.eu-west-1.amazonaws.com/sweatshirt-vintage-front.png",
            },
            {
              url: "https://medusa-public-images.s3.eu-west-1.amazonaws.com/sweatshirt-vintage-back.png",
            },
          ],
          options: [{ id: sizeOption.id }],
          variants: [
            {
              title: "S",
              sku: "BUZO-S",
              options: {
                Talle: "S",
              },
              prices: [
                {
                  amount: 25000,
                  currency_code: "ars",
                },
              ],
            },
            {
              title: "M",
              sku: "BUZO-M",
              options: {
                Talle: "M",
              },
              prices: [
                {
                  amount: 25000,
                  currency_code: "ars",
                },
              ],
            },
            {
              title: "L",
              sku: "BUZO-L",
              options: {
                Talle: "L",
              },
              prices: [
                {
                  amount: 25000,
                  currency_code: "ars",
                },
              ],
            },
            {
              title: "XL",
              sku: "BUZO-XL",
              options: {
                Talle: "XL",
              },
              prices: [
                {
                  amount: 25000,
                  currency_code: "ars",
                },
              ],
            },
          ],
          sales_channels: [
            {
              id: defaultSalesChannel.id,
            },
          ],
        },
        {
          title: "Pantalon Cargo",
          category_ids: [
            categoryResult.find((cat) => cat.name === "Pantalones")!.id,
          ],
          description:
            "Pantalon cargo de vestir. Comodo y practico.",
          handle: "pantalon-cargo",
          weight: 400,
          status: ProductStatus.PUBLISHED,
          shipping_profile_id: shippingProfile.id,
          images: [
            {
              url: "https://medusa-public-images.s3.eu-west-1.amazonaws.com/sweatpants-gray-front.png",
            },
            {
              url: "https://medusa-public-images.s3.eu-west-1.amazonaws.com/sweatpants-gray-back.png",
            },
          ],
          options: [{ id: sizeOption.id }],
          variants: [
            {
              title: "S",
              sku: "PANTALON-S",
              options: {
                Talle: "S",
              },
              prices: [
                {
                  amount: 30000,
                  currency_code: "ars",
                },
              ],
            },
            {
              title: "M",
              sku: "PANTALON-M",
              options: {
                Talle: "M",
              },
              prices: [
                {
                  amount: 30000,
                  currency_code: "ars",
                },
              ],
            },
            {
              title: "L",
              sku: "PANTALON-L",
              options: {
                Talle: "L",
              },
              prices: [
                {
                  amount: 30000,
                  currency_code: "ars",
                },
              ],
            },
            {
              title: "XL",
              sku: "PANTALON-XL",
              options: {
                Talle: "XL",
              },
              prices: [
                {
                  amount: 30000,
                  currency_code: "ars",
                },
              ],
            },
          ],
          sales_channels: [
            {
              id: defaultSalesChannel.id,
            },
          ],
        },
        {
          title: "Gorra Merch",
          category_ids: [
            categoryResult.find((cat) => cat.name === "Merch")!.id,
          ],
          description:
            "Gorra basica con logo. Perfecta para el dia a dia.",
          handle: "gorra-merch",
          weight: 150,
          status: ProductStatus.PUBLISHED,
          shipping_profile_id: shippingProfile.id,
          images: [
            {
              url: "https://medusa-public-images.s3.eu-west-1.amazonaws.com/shorts-vintage-front.png",
            },
          ],
          options: [{ id: sizeOption.id }],
          variants: [
            {
              title: "Default",
              sku: "GORRA-001",
              options: {
                Talle: "M",
              },
              prices: [
                {
                  amount: 8000,
                  currency_code: "ars",
                },
              ],
            },
          ],
          sales_channels: [
            {
              id: defaultSalesChannel.id,
            },
          ],
        },
      ],
    },
  })
  logger.info("Finished seeding product data.")

  logger.info("Seeding inventory levels...")

  const { data: inventoryItems } = await query.graph({
    entity: "inventory_item",
    fields: ["id"],
  })

  await createInventoryLevelsWorkflow(container).run({
    input: {
      inventory_levels: inventoryItems.map((item) => ({
        location_id: stockLocation.id,
        stocked_quantity: 1000000,
        inventory_item_id: item.id,
      })),
    },
  })

  logger.info("Finished seeding inventory levels data.")
}
