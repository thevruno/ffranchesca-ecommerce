import { Suspense } from "react"

import { getBrand } from "@lib/data/brand"
import { listLocales } from "@lib/data/locales"
import { getLocale } from "@lib/data/locale-actions"
import { listRegions } from "@lib/data/regions"
import { listCategories } from "@lib/data/categories"
import { listSiteMessages } from "@lib/data/site-messages"
import { StoreRegion } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import AnnouncementBar from "@modules/layout/components/announcement-bar"
import CartButton from "@modules/layout/components/cart-button"
import MobileSearch from "@modules/layout/components/mobile-search"

/** Bolsa fallback del server (mismo trazo que ShoppingBag de Medusa). */
const ShoppingBagFallback = () => (
  <svg
    width="24"
    height="24"
    viewBox="0 0 20 20"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <path
      d="M6.66667 7.5V6.66667C6.66667 4.89856 8.09856 3.33333 10 3.33333C11.9014 3.33333 13.3333 4.89856 13.3333 6.66667V7.5M3.33333 7.5H16.6667L17.5 16.6667H2.5L3.33333 7.5Z"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)
import BrandLogo from "@modules/layout/components/brand-logo"
import ProductsDropdown from "@modules/layout/components/products-dropdown"
import SearchBar from "@modules/layout/components/search-bar"
import SideMenu from "@modules/layout/components/side-menu"

export default async function Nav() {
  const [
    regions,
    locales,
    currentLocale,
    productCategories,
    announcements,
    brand,
  ] = await Promise.all([
    listRegions().then((regions: StoreRegion[]) => regions),
    listLocales(),
    getLocale(),
    listCategories().catch(() => []),
    listSiteMessages("announcement").catch(() => []),
    getBrand().catch(() => ({ store_name: "FFRANCHESCA", logo_url: null })),
  ])

  return (
    <>
      <AnnouncementBar items={announcements} />
      <div className="sticky top-0 inset-x-0 z-50 group">
      <header className="relative mx-auto border-b duration-200 bg-ui-bg-base border-ui-border-base">
        <nav className="content-container txt-xsmall-plus text-ui-fg-subtle flex items-center justify-between w-full h-16 text-small-regular">
          <div className="flex-1 basis-0 h-full flex items-center">
            {/* Menú hamburguesa: solo mobile */}
            <div className="h-full small:hidden">
              <SideMenu
                regions={regions}
                locales={locales}
                currentLocale={currentLocale}
                productCategories={productCategories}
                storeName={brand.store_name}
              />
            </div>
          </div>

          <div className="flex items-center h-full">
            <LocalizedClientLink
              href="/"
              className="txt-compact-xlarge-plus hover:text-ui-fg-base uppercase"
              data-testid="nav-store-link"
            >
              <BrandLogo priority />
            </LocalizedClientLink>
          </div>

          <div className="flex items-center gap-x-6 h-full flex-1 basis-0 justify-end">
            <div className="hidden small:flex items-center gap-x-6 h-full">
              <LocalizedClientLink
                className="hover:text-ui-fg-base"
                href="/cuenta"
                data-testid="nav-account-link"
              >
                Cuenta
              </LocalizedClientLink>
            </div>
            <Suspense
              fallback={
                <LocalizedClientLink
                  className="hover:text-ui-fg-base flex items-center"
                  href="/carrito"
                  data-testid="nav-cart-link"
                  aria-label="Carrito, 0 productos"
                >
                  <ShoppingBagFallback />
                </LocalizedClientLink>
              }
            >
              <CartButton />
            </Suspense>
          </div>
        </nav>

        {/* Lupa mobile: fila centrada bajo el logo */}
        <div className="small:hidden flex items-center justify-center h-10 border-t border-ui-border-base">
          <MobileSearch />
        </div>

        {/* Navegación central desktop, por debajo del logo */}
        <nav
          className="hidden small:block border-t border-ui-border-base"
          data-testid="nav-desktop-links"
        >
          <div className="content-container flex items-center justify-center gap-x-8 h-12 txt-xsmall-plus text-ui-fg-subtle text-small-regular">
            <LocalizedClientLink
              className="hover:text-ui-fg-base py-2"
              href="/"
              data-testid="nav-home-link"
            >
              Inicio
            </LocalizedClientLink>
            <ProductsDropdown categories={productCategories} />
            <SearchBar />
          </div>
        </nav>
      </header>
      </div>
    </>
  )
}
