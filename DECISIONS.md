# Decisiones de arquitectura

Registro liviano de decisiones importantes. Formato: contexto, opciones,
elegida, porqué y reversibilidad. Se escribe al decidir, no al final.

Convención del proyecto: respuestas operativas cortas; el porqué profundo
vive acá y en los releases.

---

## 2026-10-08 — Postgres en Supabase (free, 1 slot)
- **Contexto:** Medusa exige Postgres gestionado; equipo ya conoce Supabase.
- **Opciones:** Supabase (conocido, 2 proyectos free, pausa a los 7 días) / Neon (branching, 100 proyectos, descope de plataforma).
- **Elegida:** Supabase, un solo proyecto (`ffranchesca-prod`, Virginia).
- **Porqué:** familiaridad > branching; ya existe otro proyecto en la cuenta y solo queda 1 slot.
- **Reversible:** sí (pg_dump + restore a Neon/otra cuenta, ~15 min).

## 2026-10-08 — Redis en Upstash (free)
- **Contexto:** Medusa exige Redis (event-bus, cache, workflows).
- **Opciones:** Upstash free / Render Key Value free / in-memory (diverge de prod).
- **Elegida:** Upstash Regional, misma región que la DB.
- **Porqué:** Render KV free es efímero (pierde datos al reiniciar); in-memory diverge de prod y esconde bugs.
- **Reversible:** sí (cambiar `REDIS_URL`, sin código).

## 2026-10-08 — Backend Node en Render Free
- **Contexto:** Medusa necesita servidor Node persistente (1-2GB RAM).
- **Opciones:** Render free / Cloudflare Workers-Pages / Fly.io / VPS.
- **Elegida:** Render Free (512MB, Ohio/Virginia) solo para el web service.
- **Porqué:** único Node $0 mantenible; Workers/Pages tienen límite 128MB + 10ms CPU (imposible); Fly/Railway ya no tienen free real.
- **Reversible:** sí (cualquier Node: build `medusa build`, start dentro de `.medusa/server`).

## 2026-10-09 — Storefront: Pages → Vercel
- **Contexto:** build Next.js en Pages moría por timeout de 20 min (OpenNext reconstruye todo) + peer `next>=15.5.27` vs `15.5.21`.
- **Opciones:** persistir en Pages+OpenNext / Vercel Hobby.
- **Elegida:** Vercel (Root `apps/storefront`), Cloudflare queda como DNS.
- **Porqué:** hábitat nativo de Next.js, builds de minutos, $0. Luchar contra el adapter costaba más que una marca extra.
- **Reversible:** sí (Pages sigue existiendo; cambiar `NEXT_PUBLIC_*` + DNS).

## 2026-10-08 — Media en R2 (dentro de Cloudflare)
- **Contexto:** Render free no tiene disco persistente; uploads en `static/` se pierden por deploy.
- **Opciones:** R2 (misma cuenta, egress cero) / Supabase Storage (1GB, egress pago al crecer).
- **Elegida:** R2 (`ffranchesca-media`) + provider `@medusajs/file-s3` condicional por env.
- **Porqué:** no suma marca nueva; 10GB + cero egress aguantan tienda con fotos.
- **Reversible:** sí (quitar `S3_*` vuelve a disco local).

## 2026-10-09 — Upstash Global aceptado
- **Contexto:** Upstash free crea la DB como Global (anycast, rutea a São Paulo desde AR) sin opción de quitarlo.
- **Opciones:** aceptarlo / pelear por Regional puro / otro Redis.
- **Elegida:** aceptar Global; recrear la DB si la ruta falla.
- **Porqué:** funciona igual para nuestro volumen; recrear (endpoint nuevo) es el test definitivo y cuesta 2 min. Así se resolvió el incidente Redis.
- **Reversible:** sí (nueva DB + `REDIS_URL`).

## 2026-10-08 — Monorepo aplanado a raíz
- **Contexto:** repo con `medusa-ffranchesca/` anidado + restos muertos en raíz (package.json/lock de 8KB, node_modules huérfano).
- **Opciones:** mantener nesting + Root Directory en cada deploy / aplanar.
- **Elegida:** aplanar (`apps/` en raíz) con 1 commit de historia.
- **Porqué:** convención Medusa/docs, Root Directory trivial (`apps/backend`, `apps/storefront`), cero ambigüedad de installs.
- **Reversible:** no necesario (estructural, día 1).

## 2026-10-13 — Flujo build+start dentro de `.medusa/server`
- **Contexto:** `Could not find index.html` en prod aunque el build compilaba el Admin.
- **Opciones:** servir desde raíz con hacks / flujo oficial (cd + install + start en `.medusa/server`).
- **Elegida:** flujo oficial (mantenedor Medusa + docs): Build `... && cd .medusa/server && pnpm install --prefer-offline --ignore-workspace`, Start `cd .medusa/server && pnpm run start`.
- **Porqué:** el Admin compilado vive en `.medusa/server/public/admin` y el start lo busca relativo al cwd. Local con `develop` nunca falló porque usa otro circuito (`.medusa/client`).
- **Reversible:** n/a (es el único flujo correcto). Detalle: el install necesita `--ignore-workspace` o pnpm lo resuelve contra el workspace y no instala nada ahí.

## 2026-10-08 — Versionado semver + tags + releases
- **Contexto:** sin versiones, imposible rollback ni vender réplicas.
- **Opciones:** tags anotados por hito / sin versionar.
- **Elegida:** `v0.1.0-beta.N` → `v1.0.0` (primera venta real); release con notas en GitHub; rollback = redeploy del tag anterior.
- **Porqué:** trazabilidad gratis; cada merge a `main` sale con tag.
- **Reversible:** n/a (proceso).

## 2026-10-15 — Anti-504: middleware con fallback + keep-warm ($0)
- **Contexto:** `504 MIDDLEWARE_INVOCATION_TIMEOUT` en Vercel en cada visita fría. Causa: el middleware (Edge) hacía `fetch` bloqueante a `/store/regions` sin timeout ni fallback, y el back en Render Free tarda 60-180s en despertar (sleep 15 min + posible OOM con 512MB).
- **Opciones:** pagar Render Starter $7/mes (always-on + 2GB) / Nivel 0 gratis.
- **Elegida:** Nivel 0: middleware con timeout 4s + fallback a región `ar` + `try/catch` global (nunca 500/504), matcher achicado, y GitHub Action `keep-warm.yml` (cron 10 min a back + front, por vars `KEEP_WARM_*`).
- **Porqué:** tienda mono-región: el fetch de regiones es decorativo. El 504 desaparece aunque el back duerma; el keep-warm reduce los fríos.
- **Reversible:** sí (revert de `middleware.ts` + borrar el workflow).
- **Límite honesto:** si el back se reinicia solo bajo tráfico, es OOM de 512MB y no tiene arreglo $0 → señal para pasar a Starter.
- **2026-10-16 (enmienda):** exit 28 (timeout 180s, 0 bytes) 2-3×/día por cold starts >3 min + delays del scheduler de Actions. Endurecido: cron */5, runner fijo `ubuntu-24.04`, loop 5×120s+60s espera (ventana ~12 min), `timeout-minutes: 15`. Sin `continue-on-error`: un ping fallido deja el back dormido, el verde falso es peor que el mail. El mail queda solo para caída real (5 fallos seguidos).

## 2026-10-15 — Slugs del storefront en español (se conserva /ar y checkout)
- **Contexto:** rutas en inglés (`products`, `cart`, `account`...) en tienda solo-Argentina.
- **Opciones:** traducir slugs / traducir + eliminar `/ar` (refactor profundo de `countryCode` en capa de datos, riesgo en checkout/pagos).
- **Elegida:** traducir 9 slugs + 3 subrutas de cuenta (`productos`, `categorias`, `colecciones`, `tienda`, `carrito`, `cuenta`+`perfil`/`direcciones`/`pedidos`, `pedido`, `cambiar-clave`, `verificar-cuenta`); se conservan `/ar`, `checkout` y `mp/*` (técnicas). Sin tilde en URLs.
- **Porqué:** slugs = convención de carpetas + ~44 strings + 2 puntos del backend (email reset, migración de `cta_link` guardados via `migrate:spanish-routes`). Middleware intacto (solo mira el 1er segmento). Verificado: nuevas 200, viejas 404, checkout con carrito real 200.
- **Reversible:** sí (git mv inverso + revert de strings; costo bajo porque el cambio es mecánico).

## 2026-10-13 — Clon-por-tienda + sin staging en free
- **Contexto:** vender la tienda a otros + probar cambios grandes sin romper prod, cuidando el $0.
- **Opciones:** clon-por-tienda vs multi-tenant; staging suspendido vs ventanas de mantenimiento en prod.
- **Elegida:** clon-por-tienda (repo template + white-label por env, Fase 5); cambios grandes en prod con ventana de mantenimiento hasta pagar un plan.
- **Porqué:** aislamiento total por cliente; 2º servicio Render always-on excede las 750h free. Multi-tenant exigiría refactor de aislamiento.
- **Reversible:** parcial (la Fase 5 white-label facilita cualquier camino).
