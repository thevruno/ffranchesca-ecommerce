"use client"

import { useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { clx } from "@modules/common/components/ui"

type CategoryChild = {
  id: string
  name: string
  handle: string
}

export type ProductsDropdownCategory = {
  id: string
  name: string
  handle: string
  category_children?: CategoryChild[] | null
}

const normalize = (
  categories: HttpTypes.StoreProductCategory[]
): ProductsDropdownCategory[] =>
  categories
    .filter((c) => !c.parent_category)
    .map((c) => ({
      id: c.id,
      name: c.name,
      handle: c.handle,
      category_children:
        c.category_children?.map((child) => ({
          id: child.id,
          name: child.name,
          handle: child.handle,
        })) ?? null,
    }))

const ProductsDropdown = ({
  categories,
}: {
  categories: HttpTypes.StoreProductCategory[]
}) => {
  const roots = normalize(categories)
  const [open, setOpen] = useState(false)
  const pathname = usePathname()

  // Cerrar al navegar (click en link), con Escape o al salir el mouse
  useEffect(() => {
    setOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false)
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [open ])

  return (
    <div
      className="relative h-full flex items-center"
      data-testid="nav-products-dropdown"
      onMouseEnter={() => roots.length > 0 && setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <LocalizedClientLink
        className="hover:text-ui-fg-base py-2"
        href="/tienda"
        data-testid="nav-products-link"
        onClick={() => setOpen(false)}
      >
        Productos
      </LocalizedClientLink>

      {roots.length > 0 && open && (
        <div className="absolute top-full left-1/2 -translate-x-1/2 pt-2">
          <div className="bg-ui-bg-base border border-ui-border-base rounded-rounded shadow-elevation-card-rest min-w-[220px] p-2">
            <ul className="flex flex-col">
              {roots.map((c) => {
                const children = c.category_children?.length
                  ? c.category_children
                  : null

                return (
                  <li key={c.id} className="flex flex-col">
                    <LocalizedClientLink
                      className={clx(
                        "hover:text-ui-fg-base px-3 py-2 rounded-rounded hover:bg-ui-bg-base-hover text-ui-fg-subtle txt-small",
                        children && "txt-small-plus"
                      )}
                      href={`/categorias/${c.handle}`}
                      data-testid="nav-category-link"
                      onClick={() => setOpen(false)}
                    >
                      {c.name}
                    </LocalizedClientLink>
                    {children && (
                      <ul className="flex flex-col ml-3 mb-1">
                        {children.map((child) => (
                          <li key={child.id}>
                            <LocalizedClientLink
                              className="block hover:text-ui-fg-base px-3 py-1.5 rounded-rounded hover:bg-ui-bg-base-hover text-ui-fg-subtle txt-small"
                              href={`/categorias/${child.handle}`}
                              data-testid="nav-category-link"
                              onClick={() => setOpen(false)}
                            >
                              {child.name}
                            </LocalizedClientLink>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}

export default ProductsDropdown
