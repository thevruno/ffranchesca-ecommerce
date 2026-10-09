import { AbstractFulfillmentProviderService, MedusaError } from "@medusajs/framework/utils"
import {
  FulfillmentOption,
  CalculateShippingOptionPriceContext,
  CreateFulfillmentResult,
  ValidateFulfillmentDataContext,
} from "@medusajs/framework/types"
import CorreoArgentinoApi from "ylazzari-correoargentino"
import { Environment, DeliveredType } from "ylazzari-correoargentino/enums"
import { getMockRateCents, isCorreoMockEnabled } from "./mock"

type Options = {
  userToken: string
  passwordToken: string
  email: string
  password: string
  postalCodeOrigin: string
  environment: "TEST" | "PROD"
  mock?: boolean
}

class CorreoArgentinoFulfillmentService extends AbstractFulfillmentProviderService {
  static identifier = "correo-argentino"

  protected client: CorreoArgentinoApi
  protected options_: Options
  private authenticated = false

  constructor(_container: unknown, options: Options) {
    super()
    this.options_ = options
    this.client = new CorreoArgentinoApi()
  }

  private isMock() {
    return isCorreoMockEnabled({ mock: this.options_.mock })
  }

  private assertConfigured() {
    if (this.isMock()) return
    if (
      !this.options_.userToken ||
      !this.options_.passwordToken ||
      !this.options_.email ||
      !this.options_.password
    ) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Correo Argentino sin credenciales MiCorreo (CORREO_ARGENTINO_*). Cargalas en el .env del backend."
      )
    }
  }

  private async ensureAuthenticated() {
    if (this.authenticated) return

    this.assertConfigured()

    await this.client.initializeAll({
      userToken: this.options_.userToken,
      passwordToken: this.options_.passwordToken,
      email: this.options_.email,
      password: this.options_.password,
      environment:
        this.options_.environment === "PROD"
          ? Environment.PROD
          : Environment.TEST,
    })

    this.authenticated = true
  }

  async getFulfillmentOptions(): Promise<FulfillmentOption[]> {
    return [
      {
        id: "correo-argentino-domicilio",
        name: "Envio a domicilio",
      },
      {
        id: "correo-argentino-sucursal",
        name: "Envio a sucursal",
      },
    ]
  }

  async canCalculate(): Promise<boolean> {
    return true
  }

  async calculatePrice(
    optionData: Record<string, unknown>,
    data: Record<string, unknown>,
    context: CalculateShippingOptionPriceContext
  ): Promise<{ calculated_amount: number; is_calculated_price_tax_inclusive: boolean }> {
    const fulfillmentOptionId = (optionData.id as string) || ""
    const isSucursal = fulfillmentOptionId.includes("sucursal")

    if (this.isMock()) {
      return {
        calculated_amount: getMockRateCents(isSucursal),
        is_calculated_price_tax_inclusive: false,
      }
    }

    await this.ensureAuthenticated()

    const shippingAddress = context.shipping_address
    const postalCodeDestination = shippingAddress?.postal_code || ""
    const items = context.items || []

    let totalWeight = 0
    let maxLength = 0
    let maxWidth = 0
    let maxHeight = 0

    for (const item of items) {
      const itemWeight = (item as any).weight || 500
      const itemQuantity = (item as any).quantity || 1
      totalWeight += itemWeight * itemQuantity

      if ((item as any).length) maxLength = Math.max(maxLength, (item as any).length)
      if ((item as any).width) maxWidth = Math.max(maxWidth, (item as any).width)
      if ((item as any).height) maxHeight = Math.max(maxHeight, (item as any).height)
    }

    if (totalWeight === 0) totalWeight = 500
    if (maxLength === 0) maxLength = 30
    if (maxWidth === 0) maxWidth = 20
    if (maxHeight === 0) maxHeight = 10

    const deliveredType = isSucursal ? DeliveredType.S : DeliveredType.D

    const rates = await this.client.getRates({
      customerId: this.client.getVarCustomerId(),
      postalCodeOrigin: this.options_.postalCodeOrigin,
      postalCodeDestination,
      deliveredType,
      dimensions: [
        {
          length: maxLength,
          width: maxWidth,
          height: maxHeight,
          weight: totalWeight,
          quantity: 1,
        },
      ],
    })

    const rate = rates.rates?.[0]
    const price = rate?.price || 0

    return {
      calculated_amount: Math.round(price * 100),
      is_calculated_price_tax_inclusive: false,
    }
  }

  async validateFulfillmentData(
    optionData: Record<string, unknown>,
    data: Record<string, unknown>,
    _context: ValidateFulfillmentDataContext
  ): Promise<Record<string, unknown>> {
    return {
      ...data,
      option_id: optionData.id,
      // agency_code viaja en metadata del cart/order (lo elige el cliente
      // en el checkout después de fijar el método). Se exige en
      // createFulfillment, no acá, para no bloquear el flujo.
      agency_code: (data as any)?.agency_code,
    }
  }

  async validateOption(data: Record<string, unknown>): Promise<boolean> {
    const validIds = [
      "correo-argentino-domicilio",
      "correo-argentino-sucursal",
    ]
    return validIds.includes(data.id as string)
  }

  async createFulfillment(
    data: Record<string, unknown>,
    items: any[],
    order: any,
    fulfillment: any
  ): Promise<CreateFulfillmentResult> {
    const shippingAddress = order?.shipping_address || {}
    const fulfillmentOptionId = (data.option_id as string) || ""
    const isSucursal = fulfillmentOptionId.includes("sucursal")
    const deliveredType = isSucursal ? DeliveredType.S : DeliveredType.D

    // Sucursal elegida por el cliente en checkout (metadata) o en fulfillment data
    const agencyCode =
      ((data as any)?.agency_code as string | undefined) ||
      ((order?.metadata as any)?.correo_agency_code as string | undefined) ||
      ""
    if (isSucursal && !agencyCode) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Envío a sucursal sin sucursal seleccionada (correo_agency_code). El cliente debe elegir la sucursal en el checkout."
      )
    }

    // Modo mock: simular alta sin llamar a MiCorreo (ver mock.ts)
    if (this.isMock()) {
      return {
        data: {
          micorreo_created_at: new Date().toISOString(),
          ext_order_id: `order-${order.id}`,
          agency_code: agencyCode || "",
          mock: true,
        } as Record<string, unknown>,
        labels: [],
      }
    }

    await this.ensureAuthenticated()

    let totalWeight = 0
    let maxLength = 0
    let maxWidth = 0
    let maxHeight = 0

    for (const item of items) {
      const itemWeight = (item as any).weight || 500
      const itemQuantity = (item as any).quantity || 1
      totalWeight += itemWeight * itemQuantity

      if ((item as any).length) maxLength = Math.max(maxLength, (item as any).length)
      if ((item as any).width) maxWidth = Math.max(maxWidth, (item as any).width)
      if ((item as any).height) maxHeight = Math.max(maxHeight, (item as any).height)
    }

    if (totalWeight === 0) totalWeight = 500
    if (maxLength === 0) maxLength = 30
    if (maxWidth === 0) maxWidth = 20
    if (maxHeight === 0) maxHeight = 10

    const result = await this.client.shippingImport({
      customerId: this.client.getVarCustomerId(),
      extOrderId: `order-${order.id}-${Date.now()}`,
      orderNumber: order.display_id?.toString() || order.id,
      recipient: {
        name: `${shippingAddress.first_name || ""} ${shippingAddress.last_name || ""}`.trim(),
        email: order.email || "",
        phone: shippingAddress.phone || "",
      },
      shipping: isSucursal
        ? {
            deliveryType: deliveredType,
            agency: agencyCode,
            weight: totalWeight,
            declaredValue: (order.total || 0) / 100,
            height: maxHeight,
            length: maxLength,
            width: maxWidth,
          }
        : {
            deliveryType: deliveredType,
            address: {
              streetName: shippingAddress.address_1 || "",
              streetNumber: shippingAddress.address_2 || "",
              city: shippingAddress.city || "",
              provinceCode: shippingAddress.province || "",
              postalCode: shippingAddress.postal_code || "",
            },
            weight: totalWeight,
            declaredValue: (order.total || 0) / 100,
            height: maxHeight,
            length: maxLength,
            width: maxWidth,
          },
    })

    return {
      data: {
        micorreo_created_at: result.createdAt || "",
        ext_order_id: `order-${order.id}`,
        agency_code: agencyCode || "",
      } as Record<string, unknown>,
      labels: [],
    }
  }

  async cancelFulfillment(data: Record<string, unknown>): Promise<any> {
    return data
  }

  async createReturnFulfillment(
    fulfillment: Record<string, unknown>
  ): Promise<CreateFulfillmentResult> {
    return {
      data: (fulfillment.data || {}) as Record<string, unknown>,
      labels: [],
    }
  }

  async getFulfillmentDocuments(data: Record<string, unknown>): Promise<never[]> {
    return []
  }

  async getShipmentDocuments(data: Record<string, unknown>): Promise<never[]> {
    return []
  }

  async getReturnDocuments(data: Record<string, unknown>): Promise<never[]> {
    return []
  }

  async retrieveDocuments(
    data: Record<string, unknown>,
    documentType: string
  ): Promise<void> {
    return
  }
}

export default CorreoArgentinoFulfillmentService
