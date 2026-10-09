import { AbstractNotificationProviderService } from "@medusajs/framework/utils"
import type {
  ProviderSendNotificationDTO,
  ProviderSendNotificationResultsDTO,
} from "@medusajs/framework/types"
import { Resend } from "resend"
import { renderTemplate } from "../email/templates"

type Options = {
  apiKey?: string
  defaultFrom?: string
}

class ResendNotificationService extends AbstractNotificationProviderService {
  static identifier = "resend"

  protected options_: Options

  constructor(_container: unknown, options?: Options) {
    super()
    this.options_ = {
      apiKey: options?.apiKey || process.env.RESEND_API_KEY || "",
      defaultFrom:
        options?.defaultFrom ||
        `${process.env.EMAIL_FROM_NAME || "Ffranchesca"} <${
          process.env.EMAIL_FROM_DEFAULT || "ventas@ffranchesca.com"
        }>`,
    }
  }

  async send(
    notification: ProviderSendNotificationDTO
  ): Promise<ProviderSendNotificationResultsDTO> {
    if (!this.options_.apiKey) {
      throw new Error(
        "Resend sin API key (RESEND_API_KEY). Agregala en el .env del backend."
      )
    }
    const { subject, html, text } = renderTemplate(
      notification.template,
      (notification.data || {}) as Record<string, any>
    )
    const resend = new Resend(this.options_.apiKey)
    const data = (notification.data || {}) as Record<string, any>
    const { data: result, error } = await resend.emails.send({
      from: notification.from || this.options_.defaultFrom!,
      to: notification.to,
      subject,
      html,
      text,
      ...(data.reply_to ? { replyTo: data.reply_to } : {}),
    })
    if (error) throw new Error(`Resend: ${JSON.stringify(error).slice(0, 300)}`)
    return { id: result?.id }
  }
}

export default ResendNotificationService
