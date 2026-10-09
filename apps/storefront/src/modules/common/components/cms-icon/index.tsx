"use client"

import {
  ChatBubbleLeftRight,
  CheckCircle,
  CreditCard,
  ShieldCheck,
  Tag,
} from "@medusajs/icons"
import Back from "@modules/common/icons/back"
import FastDelivery from "@modules/common/icons/fast-delivery"
import MapPin from "@modules/common/icons/map-pin"
import Refresh from "@modules/common/icons/refresh"

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  truck: FastDelivery,
  card: CreditCard,
  refresh: Refresh,
  back: Back,
  shield: ShieldCheck,
  chat: ChatBubbleLeftRight,
  tag: Tag,
  check: CheckCircle,
  pin: MapPin,
}

/** Icono por clave CMS (Admin → Contenidos). Clave desconocida → check. */
const CmsIcon = ({
  icon,
  className,
}: {
  icon: string
  className?: string
}) => {
  const Icon = ICONS[icon] || CheckCircle
  return <Icon className={className} />
}

export default CmsIcon
