"use client"

import { Popover, PopoverPanel, Transition } from "@headlessui/react"
import useToggleState from "@lib/hooks/use-toggle-state"
import { ArrowRightMini, XMark } from "@medusajs/icons"
import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { Text, clx } from "@modules/common/components/ui"
import { Fragment } from "react"
import CountrySelect from "../country-select"
import LanguageSelect from "../language-select"
import { Locale } from "@lib/data/locales"


const SideMenuItems = {
  Inicio: "/",
  Tienda: "/tienda",
  Cuenta: "/cuenta",
  Carrito: "/carrito",
}

type SideMenuProps = {
  regions: HttpTypes.StoreRegion[] | null
  locales: Locale[] | null
  currentLocale: string | null
  productCategories?: HttpTypes.StoreProductCategory[]
  storeName?: string
}

const SideMenu = ({
  regions,
  locales,
  currentLocale,
  productCategories = [],
  storeName = "FFRANCHESCA",
}: SideMenuProps) => {
  const countryToggleState = useToggleState()
  const languageToggleState = useToggleState()
  const productsToggleState = useToggleState()

  const rootCategories = productCategories.filter((c) => !c.parent_category)

  return (
    <div className="h-full">
      <div className="flex items-center h-full">
        <Popover className="h-full flex">
          {({ open, close }) => (
            <>
              <div className="relative flex h-full">
                <Popover.Button
                  data-testid="nav-menu-button"
                  className="relative h-full flex items-center transition-all ease-out duration-200 focus:outline-none hover:text-ui-fg-base"
                >
                  Menú
                </Popover.Button>
              </div>

              {open && (
                <div
                  className="fixed inset-0 z-[60] bg-black/0 pointer-events-auto"
                  onClick={close}
                  data-testid="side-menu-backdrop"
                />
              )}

              <Transition
                show={open}
                as={Fragment}
                enter="transition ease-out duration-150"
                enterFrom="opacity-0"
                enterTo="opacity-100 backdrop-blur-2xl"
                leave="transition ease-in duration-150"
                leaveFrom="opacity-100 backdrop-blur-2xl"
                leaveTo="opacity-0"
              >
                <PopoverPanel className="flex flex-col absolute w-full pr-4 sm:pr-0 sm:w-1/3 2xl:w-1/4 sm:min-w-min h-[calc(100vh-1rem)] z-[61] inset-x-0 text-sm text-ui-fg-on-color m-2 backdrop-blur-2xl">
                  <div
                    data-testid="nav-menu-popup"
                    className="flex flex-col h-full rounded-large justify-between p-6 backdrop-blur-xl border border-white/15 shadow-elevation-modal overflow-y-auto"
                    style={{
                      background:
                        "linear-gradient(165deg, color-mix(in srgb, var(--bg-interactive) 82%, transparent), color-mix(in srgb, var(--bg-interactive) 45%, transparent))",
                    }}
                  >
                    <div
                      className="flex justify-end"
                      id="xmark"
                    >
                      <button
                        data-testid="close-menu-button"
                        onClick={close}
                        aria-label="Cerrar menú"
                        className="w-12 h-12 rounded-full bg-white/15 hover:bg-white/25 transition-colors flex justify-center items-center [&>svg]:w-7 [&>svg]:h-7"
                      >
                        <XMark />
                      </button>
                    </div>
                    <ul className="flex flex-col gap-4 items-start justify-start">
                      {Object.entries(SideMenuItems).map(([name, href]) => {
                        return (
                          <li key={name}>
                            <LocalizedClientLink
                              href={href}
                              className="text-[1.65rem] leading-9 font-medium tracking-tight hover:opacity-70 transition-opacity"
                              onClick={close}
                              data-testid={`${name.toLowerCase()}-link`}
                            >
                              {name}
                            </LocalizedClientLink>
                          </li>
                        )
                      })}
                      <li className="flex flex-col items-start">
                        <div className="flex items-center gap-2">
                          <LocalizedClientLink
                            href="/tienda"
                            className="text-[1.65rem] leading-9 font-medium tracking-tight hover:opacity-70 transition-opacity"
                            onClick={close}
                            data-testid="productos-link"
                          >
                            Productos
                          </LocalizedClientLink>
                          {rootCategories.length > 0 && (
                            <button
                              onClick={productsToggleState.toggle}
                              aria-label="Ver categorías"
                              aria-expanded={productsToggleState.state}
                              data-testid="productos-toggle"
                              className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 transition-colors flex items-center justify-center"
                            >
                              <ArrowRightMini
                                className={clx(
                                  "transition-transform duration-150",
                                  productsToggleState.state
                                    ? "-rotate-90"
                                    : "rotate-90"
                                )}
                              />
                            </button>
                          )}
                        </div>
                        {productsToggleState.state &&
                          rootCategories.length > 0 && (
                            <ul
                              className="flex flex-col gap-2.5 mt-3 ml-1 border-l border-white/20 pl-4"
                              data-testid="side-menu-categories"
                            >
                              {rootCategories.map((c) => (
                                <li
                                  key={c.id}
                                  className="flex flex-col gap-1.5"
                                >
                                  <LocalizedClientLink
                                    href={`/categorias/${c.handle}`}
                                    className="text-lg leading-7 text-white/90 hover:text-white transition-colors"
                                    onClick={close}
                                    data-testid="category-link"
                                  >
                                    {c.name}
                                  </LocalizedClientLink>
                                  {c.category_children &&
                                    c.category_children.length > 0 && (
                                      <ul className="flex flex-col gap-1.5 ml-3">
                                        {c.category_children.map((child) => (
                                          <li key={child.id}>
                                            <LocalizedClientLink
                                              href={`/categorias/${child.handle}`}
                                              className="text-base leading-6 text-white/65 hover:text-white transition-colors"
                                              onClick={close}
                                              data-testid="category-link"
                                            >
                                              {child.name}
                                            </LocalizedClientLink>
                                          </li>
                                        ))}
                                      </ul>
                                    )}
                                </li>
                              ))}
                            </ul>
                          )}
                      </li>
                    </ul>
                    <div className="flex flex-col gap-y-6">
                      {!!locales?.length && (
                        <div
                          className="flex justify-between"
                          onMouseEnter={languageToggleState.open}
                          onMouseLeave={languageToggleState.close}
                        >
                          <LanguageSelect
                            toggleState={languageToggleState}
                            locales={locales}
                            currentLocale={currentLocale}
                          />
                          <ArrowRightMini
                            className={clx(
                              "transition-transform duration-150",
                              languageToggleState.state ? "-rotate-90" : ""
                            )}
                          />
                        </div>
                      )}
                      <div
                        className="flex justify-between"
                        onMouseEnter={countryToggleState.open}
                        onMouseLeave={countryToggleState.close}
                      >
                        {regions && (
                          <CountrySelect
                            toggleState={countryToggleState}
                            regions={regions}
                          />
                        )}
                        <ArrowRightMini
                          className={clx(
                            "transition-transform duration-150",
                            countryToggleState.state ? "-rotate-90" : ""
                          )}
                        />
                      </div>
                      <Text className="flex justify-between txt-compact-small">
                        © {new Date().getFullYear()} {storeName}. Todos los
                        derechos reservados.
                      </Text>
                    </div>
                  </div>
                </PopoverPanel>
              </Transition>
            </>
          )}
        </Popover>
      </div>
    </div>
  )
}

export default SideMenu
