import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"
import { z } from "@medusajs/framework/zod"

const schema = z.object({
  cart_id: z.string().optional(),
  order_id: z.string().optional(),
  proof_url: z.string().url(),
  provider: z.string().optional(),
})

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const orderModule = req.scope.resolve(Modules.ORDER) as any
  const cartModule = req.scope.resolve(Modules.CART) as any

  // 1) Multipart file upload: save file, then persist URL to cart/order metadata
  const files = (req as any).files as any[] | undefined
  if (files && files.length > 0) {
    const cartId = (req.body as any)?.cart_id as string | undefined
    const orderId = (req.body as any)?.order_id as string | undefined
    const provider = (req.body as any)?.provider as string | undefined
    try {
      const fileModule = req.scope.resolve(Modules.FILE) as any
      const uploaded = await fileModule.createFiles(
        files.map((f: any) => ({
          filename: f.originalname || f.filename || `proof-${Date.now()}.jpg`,
          mimeType: f.mimetype || "image/jpeg",
          content: f.buffer?.toString("base64") || f.path,
        }))
      )
      const url = uploaded?.[0]?.url
      const metadata = {
        payment_proof_url: url,
        payment_proof_provider: provider || "pending",
        payment_proof_at: new Date().toISOString(),
      }
      if (orderId && url) {
        try {
          await orderModule.updateOrders(orderId, { metadata })
        } catch {}
      } else if (cartId && url) {
        try {
          await cartModule.updateCarts(cartId, { metadata })
        } catch {}
      }
      return res.json({ proof_url: url, files: uploaded, cart_id: cartId, order_id: orderId })
    } catch (e) {
      return res.status(500).json({ message: "File upload failed" })
    }
  }

  // 2) JSON with proof_url
  const body = schema.parse(req.body)
  const metadata = {
    payment_proof_url: body.proof_url,
    payment_proof_provider: body.provider || "pending",
    payment_proof_at: new Date().toISOString(),
  }

  if (body.order_id) {
    try {
      await orderModule.updateOrders(body.order_id, { metadata })
    } catch (e) {
      return res.status(404).json({ message: "Order not found" })
    }
  }

  // If cart_id provided, save proof to cart metadata (pre-order step)
  if (body.cart_id) {
    try {
      await cartModule.updateCarts(body.cart_id, { metadata })
    } catch (e) {
      // ignore if cart not found (already converted to order), still return url
    }
  }

  res.json({ proof_url: body.proof_url, cart_id: body.cart_id, order_id: body.order_id })
}

// Also allow file upload via multipart: if req.files exists, upload via file module and return urls
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  res.json({ message: "POST with {proof_url, cart_id} or multipart file" })
}
