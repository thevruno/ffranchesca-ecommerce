# AGENTS.md

## Overview

Tienda e-commerce para Argentina construida con MedusaJS v2 (backend Node.js + storefront Next.js 15). Integrada con **MercadoPago** como proveedor de pagos y **Correo Argentino** como proveedor de envios. Monorepo Turborepo con pnpm.

## Directory Structure

```text
.
├── apps/
│   ├── backend/                  # Medusa application (@dtc/backend)
│   │   ├── medusa-config.ts      # Medusa config: DB, modules (MP + CA), CORS
│   │   └── src/
│   │       ├── api/              # API routes: api/store/*, api/admin/* (file-based)
│   │       ├── migration-scripts/# Seed scripts (seed-argentina.ts)
│   │       ├── modules/          # Custom modules
│   │       │   └── correo-argentino/  # Fulfillment provider (service.ts + index.ts)
│   │       └── workflows/        # Workflows and workflow steps
│   └── storefront/               # Next.js 15 storefront (@dtc/storefront)
├── docker-compose.yml            # PostgreSQL 16 + Redis 7
└── AGENTS.md                     # This file
```

## Package Manager

**pnpm** (declared in `packageManager` field). Detect before running anything:

```bash
node -p "require('./package.json').packageManager ?? 'unset'"
```

## Commands

Run from the monorepo root (repo root, where `pnpm-workspace.yaml` lives) unless noted.

### Development

```bash
pnpm run dev                # all apps
pnpm run backend:dev        # backend only (http://localhost:9000, admin at /app)
pnpm run storefront:dev     # storefront only (http://localhost:8000)
```

### Database

```bash
cd apps/backend
pnpm exec medusa db:generate <module-name>   # generate migrations for custom module
pnpm exec medusa db:migrate                  # run migrations
pnpm exec medusa user -e admin@test.com -p supersecret
```

### Seed

```bash
# Seed Argentina data (region, products, shipping options, etc.)
pnpm run backend:seed:argentina

# Seed Retiro + Delivery-por-cuenta-cliente shipping options (idempotent)
cd apps/backend && pnpm run seed:delivery

# Migrate domicilio/sucursal to calculated Correo options + link provider (idempotent)
cd apps/backend && pnpm run seed:correo

# Or directly from backend:
cd apps/backend && pnpm run seed:argentina
```

### Build

```bash
pnpm run build              # all apps
pnpm run start              # build then start
```

### Lint

```bash
pnpm run lint                          # all apps via turbo
cd apps/backend && pnpm run lint       # medusa lint
cd apps/storefront && pnpm run lint    # next lint
```

## Custom Modules

### Correo Argentino (Fulfillment Provider)

**Location:** `apps/backend/src/modules/correo-argentino/`

Provides shipping rate calculation and shipment creation via the MiCorreo API.

- **service.ts:** Extends `AbstractFulfillmentProviderService`. Implements rate calculation via `getRates()` and shipment creation via `shippingImport()`.
- **index.ts:** Module provider definition (`ModuleProvider(Modules.FULFILLMENT, ...)`).
- **Registered in:** `medusa-config.ts` under `modules > @medusajs/medusa/fulfillment > providers`.

**Shipping options created by seed (`seed:correo`):**
- `Envío a domicilio — Correo Argentino` (`price_type: "calculated"`, `data.id: "correo-argentino-domicilio"`)
- `Envío a sucursal — Correo Argentino` (`price_type: "calculated"`, `data.id: "correo-argentino-sucursal"`)

Rates are fetched in real-time at checkout via `calculatePrice()` (DeliveredType D/S).
Without MiCorreo creds, calculation fails gracefully (400) and the storefront disables those options.

**Provider ID in Medusa:** `correo-argentino_correo-argentino` (linked to stock locations by `seed-correo-shipping.ts`).

**Sucursales:** `GET /store/correo-agencies?province=X` proxies MiCorreo `getAgencies()` with 1h in-memory cache. Returns `{ agencies: [{code, name, city, address, postal_code, phone}] }`. 400 on invalid province, 503 without creds.
Checkout (`shipping/index.tsx`) shows province select (auto from address, default Córdoba) + agency dropdown when sucursal is selected; persists `correo_agency_code/_name/_province` to cart metadata (propagated to order by subscriber). `createFulfillment()` requires `agency_code` for sucursal and sends `deliveryType: S` + `agency` (no address); domicilio sends address. `shippingImport` returns only `createdAt` — stored as `micorreo_created_at` + `ext_order_id`.

**Rango delivery propio (anillo Circunvalación):** `GET|POST /store/delivery-range` (`address_1, city?, postal_code?`) geocodifica con Nominatim estructurado (1 req/s serializado, caché 7d/500 entradas) y chequea punto-en-polígono (`ring.ts`, ~13 vértices, calibrado con direcciones reales). Responde `{inside: bool|null, lat?, lon?}`; `null` = desconocido (falla abierta). Checkout muestra aviso verde dentro / ámbar fuera solo para "Delivery por cuenta del cliente"; fuera nunca bloquea. Nota: el matcher de esa opción es regex `/delivery.*(cuenta|cliente|propio)/` y `isCustomerDeliverySelected` debe ser booleano (un array en deps de useEffect = loop infinito de fetches).

**Modo mock (sin credenciales MiCorreo):** `CORREO_ARGENTINO_MOCK=true` en `apps/backend/.env` (ver `.env.template`). Todo el flujo funciona sin API real: `calculatePrice` devuelve tarifa mock (envs `CORREO_ARGENTINO_MOCK_RATE_DOMICILIO/_SUCURSAL`, centavos, default 0), agencies devuelve `{agencies: [], mock: true}` y el checkout muestra input manual de código + badge "modo prueba", `createFulfillment` simula el alta (`mock: true` en data). Lógica centralizada en `src/modules/correo-argentino/mock.ts`. Con credenciales oficiales: `MOCK=false` + 4 campos, reiniciar backend, sin cambios de código.

### Manual Payments (Payment Providers)

**Location:** `apps/backend/src/modules/payment-{bank,pending,pickup}/`

Manual payment methods for Argentina (no gateway): bank transfer, pending/proof, in-store pickup.

- **service.ts:** Extends `AbstractPaymentProvider`. Minimal pending/authorized/captured flow + `refundPayment` + `getWebhookActionAndData` (`not_supported`).
- **index.ts:** Module provider definition (`ModuleProvider(Modules.PAYMENT, ...)`).
- **Registered in:** `medusa-config.ts` under `modules > @medusajs/medusa/payment > providers`.

**Offered at checkout (region Argentina):**
- `pp_bank_transfer_bank-transfer` → "Transferencia bancaria" (bank data shown in payment step AND review step from `/store/bank-accounts`)
- `pp_mercadopago_pro_checkout-pro` → "Mercado Pago" (redirect to `checkout_url`, order created on return)
- `pp_manual_pickup_manual-pickup` → "Efectivo en taller" (offered ONLY with Retiro shipping; UI disables + validates)

`pp_system_default` and `pp_pending_payment_pending-payment` stay registered but are NOT offered (see `sync-region-payments.ts` WANTED/RETIRED lists + `seed-argentina.ts`).

**Storefront:** `payment/index.tsx` lists providers from `listCartPaymentMethods(region_id)`; `constants.tsx: isManual()` covers all manual ids so `PaymentButton` places the order. Bank details fetched from `/store/bank-accounts`.

**Proof upload:** `POST /store/payment-proof` accepts `{order_id?, cart_id?, proof_url?, provider?}` JSON or multipart `files + order_id/cart_id`. Persists to order/cart metadata (`payment_proof_url/_provider/_at`). Subscriber `src/subscribers/order-metadata.ts` (`order.placed`) copies `payment_subtype`, `customer_delivery_*`, `payment_proof_*` from cart to order if missing.

### Mercado Pago Checkout Pro (Payment Provider)

**Location:** `apps/backend/src/modules/mercadopago-checkout-pro/` (replaces the legacy `@nicogorga` Brick plugin, uninstalled).

- **Flow:** `initiatePayment` creates an MP Order (`POST /v1/orders`, `type: online`, `processing_mode: manual`, idempotency = cart id) and returns `checkout_url`. Storefront redirects the buyer; MP returns to `/ar/mp/success|failure|pending?cart_id=...`; success authorizes the session and completes the cart (order created on return). Capture confirmed via custom webhook `POST /store/mp-webhook` (uses `req.scope`, correlates by `external_reference`/session `data.mp_order_id`, verifies status server-to-server before capturing; always 200).
- **Design note:** payment providers only see the payment module cradle (no `container.resolve("cart")` — it throws). The storefront sends a cart snapshot (`cart_id, email, currency_code, total, items`) in session `data`; the provider never touches other modules.
- **Registered in:** `medusa-config.ts` only when `MERCADOPAGO_ACCESS_TOKEN` is set. Region enabled via `sync-region-payments.ts` (skipped with a log line if not registered).
- **Provider ID:** `pp_mercadopago_pro_checkout-pro`.
- **Storefront:** `payment-button` MP case redirects to `checkout_url`; `src/modules/mp/` handles returns.
- **Env:** `MERCADOPAGO_ACCESS_TOKEN` (sandbox = seller test user's PROD token), `MP_RETURN_BASE_URL` (default `http://localhost:8000`).

**TEST credentials (Argentina):**
1. mercadopago.com.ar → Tus integraciones → Crear aplicación → Pagos online (Checkout Pro).
2. Cuentas de prueba: crear vendedor + comprador (comprador con email `@testuser.com`).
3. `MERCADOPAGO_ACCESS_TOKEN` = Access Token de PRODUCCIÓN del vendedor de prueba.
4. Tarjetas de prueba de la doc AR (titular `APRO` aprueba, `OTHE` rechaza).
5. Reiniciar backend → correr `seed:correo` equivalente: `pnpm exec medusa exec src/migration-scripts/sync-region-payments.ts` → MP aparece en checkout.
6. Webhook local: `ngrok http 9000` → URL `https://<ngrok>/store/mp-webhook` en el panel de la app (notificaciones). Sin webhook el pago queda `authorized` (la orden sandbox expira en 1h).

## Environment Variables

### Backend (`apps/backend/.env`)

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `REDIS_URL` | Yes | Redis connection string |
| `JWT_SECRET` | Yes | JWT signing secret |
| `COOKIE_SECRET` | Yes | Cookie signing secret |
| `STORE_CORS` | Yes | Allowed origins for store API |
| `ADMIN_CORS` | Yes | Allowed origins for admin |
| `AUTH_CORS` | Yes | Allowed origins for auth |
| `MERCADOPAGO_ACCESS_TOKEN` | Yes | MercadoPago API access token (sandbox: seller test user PROD token) |
| `MERCADOPAGO_WEBHOOK_SECRET` | No | MercadoPago webhook secret |
| `MP_RETURN_BASE_URL` | Yes | Storefront base URL for MP return URLs (default `http://localhost:8000`) |
| `CORREO_ARGENTINO_USER_TOKEN` | Yes | MiCorreo API user token |
| `CORREO_ARGENTINO_PASSWORD_TOKEN` | Yes | MiCorreo API password token |
| `CORREO_ARGENTINO_EMAIL` | Yes | MiCorreo account email |
| `CORREO_ARGENTINO_PASSWORD` | Yes | MiCorreo account password |
| `CORREO_ARGENTINO_ENV` | Yes | `TEST` or `PROD` |
| `CORREO_ARGENTINO_POSTAL_CODE_ORIGIN` | Yes | Origin postal code for rate quotes |

### Storefront (`apps/storefront/.env.local`)

| Variable | Required | Description |
|----------|----------|-------------|
| `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` | Yes | Medusa publishable API key |
| `NEXT_PUBLIC_MEDUSA_BACKEND_URL` | Yes | Backend URL (default: `http://localhost:9000`) |
| `NEXT_PUBLIC_DEFAULT_REGION` | Yes | Default region code (set to `ar`) |
| `NEXT_PUBLIC_MERCADOPAGO_PUBLIC_KEY` | Yes | MercadoPago public key for Payment Brick |

## Checkout Flow

```
[Customer arrives] → middleware.ts resolves country code (ar)
    ↓
checkout/page.tsx → PaymentWrapper → CheckoutForm
    ↓
Step 1: Addresses → setAddresses() → redirect to ?step=delivery
    ↓
Step 2: Shipping → calculates calculated prices (Correo Argentino) → setShippingMethod()
    ↓
Step 3: Payment → RadioGroup selects MercadoPago → initiatePaymentSession()
    ↓
Step 4: Review → PaymentButton → placeOrder()
    ↓
Order confirmed → /ar/pedido/{id}/confirmed
```

## Disponibilidad online ($0)

- El middleware (`apps/storefront/src/middleware.ts`) tiene timeout 4s + fallback a la región por defecto: nunca tira 504 aunque el back esté dormido.
- `.github/workflows/keep-warm.yml` (cron 10 min) mantiene despierto a Render. Requiere en GitHub → Settings → Actions: vars `KEEP_WARM_BACKEND_URL` / `KEEP_WARM_STOREFRONT_URL` (sin `/` final) + secret `KEEP_WARM_PUBLISHABLE_KEY`. Sin vars, los pasos se saltean en verde.
- Vercel debe tener `NEXT_PUBLIC_DEFAULT_REGION=ar` (si falta, el fallback cae a `dk`).
- Si el back se reinicia solo bajo tráfico = OOM (512MB < 1-2GB que pide Medusa) → pasar a Render Starter, no hay arreglo $0.

## Troubleshooting

### "Could not find index.html in the admin build directory" on `medusa start`
- Flujo oficial obligatorio: `medusa build` genera app standalone en `.medusa/server`; el start debe correr **dentro** de ese dir (con sus propias deps instaladas). Desde `apps/backend` el Admin vive en `.medusa/server/public/admin`, pero `start` lo busca relativo al cwd.
- Render: Build `pnpm install --frozen-lockfile && pnpm run build && cd .medusa/server && pnpm install --prefer-offline` · Start `cd .medusa/server && pnpm run start`.
- Local funciona con `develop` porque sirve el Admin desde `.medusa/client` (otro circuito); este error solo aparece en build+start. Verificado 2026-10.

### "payment session not found" or payment fails
- Check `MERCADOPAGO_ACCESS_TOKEN` is set and valid
- Ensure the MercadoPago provider is registered in `medusa-config.ts`
- Check backend logs for API errors from MercadoPago

### "fulfillment provider not registered"
- Ensure `correo-argentino` is in the `providers` array of the fulfillment module in `medusa-config.ts`
- Run `pnpm exec medusa db:generate correo-argentino` and `pnpm exec medusa db:migrate`

### Shipping rate calculation fails
- Check `CORREO_ARGENTINO_*` env vars are set
- Verify credentials are valid (test mode: `CORREO_ARGENTINO_ENV=TEST`)
- Check that `CORREO_ARGENTINO_POSTAL_CODE_ORIGIN` is set to a valid Argentine postal code

### Database connection refused
- Start infrastructure: `docker compose up -d` from project root
- Verify `DATABASE_URL` matches the docker-compose DB name

### Redis connection refused
- Start Redis: `docker compose up -d redis`
- Verify `REDIS_URL=redis://localhost:6379`

### Storefront shows "dk" or wrong country
- Set `NEXT_PUBLIC_DEFAULT_REGION=ar` in `apps/storefront/.env.local`
- Clear browser cookies and restart dev server

## Clonar para una nueva tienda

Todo lo específico de la tienda vive en env vars y seeds idempotentes:

1. Copiar `apps/backend/.env.template` → `apps/backend/.env` y completar: `DATABASE_URL`, `JWT_SECRET`/`COOKIE_SECRET`, `STORE/ADMIN/AUTH_CORS`, `MERCADOPAGO_*`, `CORREO_ARGENTINO_*` (o `MOCK=true` para arrancar sin credenciales), `RESEND_API_KEY` + `EMAIL_FROM_*`, `NEXT_PUBLIC_*` en `apps/storefront/.env.local`.
2. `docker compose up -d` + `pnpm exec medusa db:migrate` + `pnpm exec medusa user -e ... -p ...`.
3. Seeds (todos idempotentes, orden): `seed:argentina` → `seed:delivery` → `seed:correo` → `seed:email` → `medusa exec src/migration-scripts/sync-region-payments.ts`.
4. Lo único hardcodeado por tienda: dirección/WhatsApp del taller en `shipping/index.tsx`, `post-order-actions`, widget `order-delivery-payment.tsx` y nombres de `seed-delivery-options.ts` (buscar `3516318939` y `Manuel Carles`).

## Off-Limits

- `apps/backend/.medusa/`, `.next/`, `dist/`, `out/`, `.turbo/` — build output, regenerated
- The lockfile (`pnpm-lock.yaml`) — never hand-edit; change only via `pnpm add/remove`
- `.env` / `.env.local` — never commit secret values. Edit `.env.template` instead
- Existing migrations in `src/modules/*/migrations/` — add new migration, don't rewrite

## Testing MercadoPago

1. Create a MercadoPago developer account at https://www.mercadopago.com.ar/developers
2. Create an application → "Pagos Online" → "Checkout API"
3. Copy TEST credentials to `.env`
4. Test cards:
   - Approved: `5031 7557 3453 0604` CVV: `123`
   - Rejected: `5031 7557 3453 0604` CVV: `456`
   - Pending: `5031 7557 3453 0604` CVV: `789`
5. Expiry: `11/25` or any future date

## Testing Correo Argentino

1. Create TEST credentials from Correo Argentino: https://www.correoargentino.com.ar/MiCorreo/public/contact
2. Set `CORREO_ARGENTINO_ENV=TEST`
3. Origin postal code is `5000` (Cordoba Capital)

## Emails (Resend)

- Provider: `src/modules/notification-resend/` (`ModuleProvider(Modules.NOTIFICATION)`), registered in `medusa-config.ts` with `channels: ["email"]` (required — without it Medusa never routes email notifications to the provider).
- Templates: `src/modules/email/templates.ts` (`order-confirmation`, `password-reset`, `admin-invite`, `shipment-created`). Edit texts/styles there.
- Sender: `src/modules/email/resolve-sender.ts` reads CMS `EmailSetting` (id `default`, editable at Admin → Tienda → Remitente de Emails) with env fallback (`EMAIL_FROM_NAME`/`EMAIL_FROM_DEFAULT`). All sends go through `sendEmail()` helper, which never throws (logs `[email]` warn, orders keep working).
- Subscribers: `order-confirmation-email` (order.placed), `password-reset-email` (auth.password_reset), `invite-email` (invite.created/resent), `shipment-email` (order.fulfillment_created).
- Storefront reset page: `/ar/reset-password?token=&email=` (minimal form, `sdk.auth.updateProvider`).
- Env: `RESEND_API_KEY`, `STOREFRONT_URL`, `BACKEND_URL`. Seed: `pnpm run seed:email`.

## Precios e IVA

- Convención: cargar **solo "Precio ARS"** (moneda) por variante; dejar vacía la columna "Precio Argentina" (región). Auditoría 2026-10: las 17 variantes tienen solo precio moneda, sin duplicados. Si algún día se necesita precio distinto por región, el de región prevalece sobre el de moneda.
- IVA 21% inclusivo: tasa `IVA` 21% default en la tax region AR + `PricePreference` `is_tax_inclusive` en `region_id` (Argentina) y `currency_code` (ars). Seed: `pnpm run seed:tax` (idempotente). Los precios cargados son finales al público y no cambian ($15.000 → neto $12.396 + IVA $2.604 en tax lines).
- Verificado vía API: `calculated_price.is_calculated_price_tax_inclusive=true`, `calculated_amount` intacto.

## Tienda (datos del negocio)
- Modelo CMS `StoreInfo` (id `default`, campo `pickup_address`). Seed: `pnpm run seed:store` (idempotente).
- Admin (`/app` → Tienda, `src/admin/routes/store/page.tsx`): 4 secciones (Marca → `/admin/brand-settings`, Datos Bancarios+WhatsApp → `/admin/bank-accounts`, Punto de Retiro → `/admin/store-info`, Remitente de Emails → `/admin/email-settings`). La ruta vieja Emails se eliminó; Home quedó solo con hero+carruseles.
- Marca: modelo CMS `BrandSetting` (id `default`, `store_name` + `logo_url` nullable + `logo_size` small|medium|large). Seed: `pnpm run seed:brand` (idempotente, corre también en `db:migrate`). Editor en Tienda → Marca: al elegir archivo corre `src/admin/lib/image-prep.ts` (cero deps, canvas local: detecta fondo plano → lo quita → recorta márgenes; si ya trae alfa lo salta; si es complejo avisa y guarda el original) + presets S/M/L + mock del header/footer a tamaño real. Storefront: `GET /store/brand-settings` → `lib/data/brand.ts:getBrand()` (fallback `FFRANCHESCA`/sin logo/medium, `revalidate: 60`) → `BrandLogo` (header h-8/h-10/h-14, footer +1 nivel, wordmark si no hay logo). Sin "Medusa Store" en el storefront (header, footer, copyrights, títulos, registro, review).
- Storefront: `GET /store/store-info` (público, `{pickup_address}`) → punto de retiro en confirmación (`post-order-actions`, con fallback hardcodeado). El nombre de la opción de envío "Retiro en taller" sigue saliendo del seed (`seed-delivery-options.ts`).
- Nombres propios: canal `Tienda Online`, perfil de envío `Envíos Ffranchesca` (renombrados via `rename-store-basics.ts`). Los seeds los buscan tolerante (nuevo → viejo → primero), no hardcodear otros nombres.

## Testing Emails

1. Create account at resend.com → API key → `RESEND_API_KEY=` in `apps/backend/.env` → restart backend (config change).
2. Verify domain in Resend (DNS) to deliver to customers; unverified accounts only deliver to your own email.
3. Place a test order → check inbox + backend log `[email] <template> → <to>`.
4. Change sender at Admin (`/app` → Emails) → new order → confirm new From.

## Apariencia (paletas)

- Modelo CMS `ThemeSetting` (id `default`, campo `palette`: `actual` | `mauve` | `lavender` | `plum` | `rose`). Seed: `pnpm run seed:theme` (idempotente, arranca en `actual`).
- Admin (`/app` → Apariencia, `src/admin/routes/appearance/page.tsx`): tarjetas con swatches, POST a `/admin/theme-settings`.
- Storefront: `GET /store/theme-settings` (público) → `lib/data/theme.ts:getThemePalette()` (fallback `actual`, `revalidate: 60`) → `data-theme` en `<html>` (root `layout.tsx`). `actual` no setea atributo (= CSS original intacto).
- Paleta `mauve` = bloque `html[data-theme="mauve"]` en `src/styles/globals.css` (override de vars del preset, espec. mayor que `:root`). Idem `lavender`/`plum`/`rose`. Tipografía editorial: `Cormorant_Garamond` vía `next/font` + clase `.font-editorial` (hero, títulos de categoría/tienda/producto); `Inter` real cableado a `fontFamily.sans` en `tailwind.config.js`.
- Agregar paleta nueva: valor al enum `THEME_PALETTES` (`src/api/admin/theme-settings/route.ts`), entrada en `PALETTES` del admin, bloque `[data-theme="<id>"]` en CSS. Sin cambios de componentes.

## Contenidos (textos + barra de anuncios)

- Modelo CMS `SiteMessage` (`slot`: `product-shipping` | `announcement`; campos `title/body/icon/link/is_active/rank`). Seed: `pnpm run seed:content` (idempotente por slot).
- Admin (`/app` → Contenidos, `src/admin/routes/content/page.tsx`): edición por fila (icono por `Select` del set `truck/card/refresh/back/shield/chat/tag/check/pin`, `Switch` activo). Patrón visual = página Home (título fuera, `Container p-0` por sección).
- Storefront: `GET /store/site-messages?slot=` (solo activos, orden por `rank`) → `lib/data/site-messages.ts` (`revalidate: 60`; fallback a textos ES hardcodeados en ficha, vacío en barra). Iconos: `common/components/cms-icon`. Barra: `layout/components/announcement-bar` (sobre el header, fuera del sticky, scroll-snap en mobile, null si vacía).

## Home (hero + carruseles)
- Modelo CMS `HomeSection` (`type`: `hero` | `product_carousel`; `configuration` JSON libre). Admin (`/app` → Home): hero + **N carruseles** (lista con orden ↑↓, activo, eliminar) + datos bancarios.
- Destino del botón del hero (`cta_link`): select de destino (todos / últimos / colección / categoría / personalizado) + select de colección/categoría o input libre. Se guarda como path string (`/store`, `/store?sortBy=created_at`, `/collections|/categories/[handle]`); valores viejos se parsean al abrir. Sin cambios en backend/storefront.
- Fuentes de carrusel (`configuration.source`): `latest` | `collection` (select de colecciones, guarda id+handle) | `category` (select de categorías) | `featured` (`product_ids` en orden de selección). Selects leen APIs built-in del admin (`/admin/collections`, `/admin/product-categories`, `/admin/products`).
- Storefront: `home-sections.tsx` renderiza por `rank`; `product-carousel` resuelve cada fuente (`category_id`, `id[]` preservando orden) y `Ver todos` apunta a `/collections|/categories/[handle]` o `/store`. Retrocompatible con configs viejas (`collection_id` como handle).

## Productos (admin UX)

- Widget `product-readiness.tsx` (`product.details.after`): checklist ¿Listo para vender? (publicado, canal, categoría, precio ARS, stock, peso) + mini-glosario (manejador=URL, tipo, etiquetas, kit, SKU).
- Subscriber `product-default-channel.ts` (`product.created`): vincula a `Tienda Online` si nace sin canal (try/catch, nunca bloquea).
- Eliminar producto del admin es soft-delete en cascada (variantes, inventario, links); archivos subidos quedan huérfanos; el handle se puede reutilizar; el storefront puede mostrarlo fantasma hasta el revalidate.
