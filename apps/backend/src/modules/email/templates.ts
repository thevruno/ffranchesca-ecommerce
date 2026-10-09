/**
 * Templates de email. Para modificar textos/estilos, editar acá.
 * Cada template recibe `data` del subscriber y devuelve subject/html/text.
 */

export type EmailTemplateId =
  | "order-confirmation"
  | "password-reset"
  | "admin-invite"
  | "shipment-created"

export type RenderedEmail = { subject: string; html: string; text: string }

const shell = (title: string, body: string) => `<!doctype html>
<html><body style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;color:#111">
<h1 style="font-size:22px;margin-bottom:16px">${title}</h1>
${body}
<hr style="margin:24px 0;border:none;border-top:1px solid #eee" />
<p style="font-size:12px;color:#888">Ffranchesca — Si tenés dudas respondé este email o escribinos por WhatsApp.</p>
</body></html>`

const esc = (v: unknown) =>
  String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")

export function renderTemplate(
  template: string,
  data: Record<string, any> = {}
): RenderedEmail {
  switch (template as EmailTemplateId) {
    case "order-confirmation": {
      const items = (data.items || [])
        .map(
          (it: any) =>
            `<li>${esc(it.title)} × ${it.quantity} — ${esc(it.price)}</li>`
        )
        .join("")
      const subject = `Tu pedido #${data.display_id} fue confirmado`
      const body = `
        <p>¡Gracias por tu compra, ${esc(data.customer_name || "")}!</p>
        <p><b>Total: ${esc(data.total)}</b></p>
        <p><b>Entrega:</b> ${esc(data.shipping_name || "")}${
        data.agency ? ` — Sucursal: ${esc(data.agency)}` : ""
      }</p>
        <p><b>Pago:</b> ${esc(data.payment_title || "")}</p>
        ${items ? `<p>Detalle:</p><ul>${items}</ul>` : ""}
        ${
          data.proof_instructions
            ? `<p>${esc(data.proof_instructions)}</p>`
            : ""
        }
        <p>Podés ver tu pedido y subir el comprobante desde tu cuenta.</p>`
      return {
        subject,
        html: shell("Pedido confirmado", body),
        text: `${subject}. Total: ${data.total}. Entrega: ${data.shipping_name}. Pago: ${data.payment_title}.`,
      }
    }
    case "password-reset": {
      const subject = "Restablecé tu contraseña"
      const body = `
        <p>Recibimos un pedido para restablecer tu contraseña.</p>
        <p><a href="${esc(data.reset_url)}">Hacé clic acá para elegir una nueva contraseña</a></p>
        <p>Si no fuiste vos, ignorá este mensaje.</p>`
      return {
        subject,
        html: shell("Restablecer contraseña", body),
        text: `${subject}: ${data.reset_url}`,
      }
    }
    case "admin-invite": {
      const subject = "Te invitaron al panel de Ffranchesca"
      const body = `
        <p>Te crearon un acceso al panel de administración.</p>
        <p><a href="${esc(data.invite_url)}">Aceptar invitación</a></p>`
      return {
        subject,
        html: shell("Invitación al panel", body),
        text: `${subject}: ${data.invite_url}`,
      }
    }
    case "shipment-created": {
      const subject = `Tu pedido #${data.display_id} está en camino`
      const body = `
        <p>¡Buenas noticias! Tu pedido ya fue despachado.</p>
        <p><b>Entrega:</b> ${esc(data.shipping_name || "")}${
        data.agency ? ` — Sucursal: ${esc(data.agency)}` : ""
      }</p>
        ${data.tracking ? `<p><b>Seguimiento:</b> ${esc(data.tracking)}</p>` : ""}
        <p>Te avisaremos por WhatsApp cuando esté en camino.</p>`
      return {
        subject,
        html: shell("Pedido en camino", body),
        text: `${subject}. Entrega: ${data.shipping_name}.`,
      }
    }
    default:
      throw new Error(`Template de email desconocido: ${template}`)
  }
}
