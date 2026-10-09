import React from "react"

import { IconProps } from "types/icon"

const Bank: React.FC<IconProps> = ({
  size = "20",
  color = "currentColor",
  ...attributes
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      {...attributes}
    >
      <path
        d="M10 2L2.5 6.5H17.5L10 2Z"
        fill={color}
      />
      <rect x="3.5" y="8" width="2" height="6" rx="0.5" fill={color} />
      <rect x="7" y="8" width="2" height="6" rx="0.5" fill={color} />
      <rect x="11" y="8" width="2" height="6" rx="0.5" fill={color} />
      <rect x="14.5" y="8" width="2" height="6" rx="0.5" fill={color} />
      <rect x="2.5" y="15.5" width="15" height="2" rx="0.5" fill={color} />
    </svg>
  )
}

export default Bank
