# DolyNation Frontend — `dolynation-tonatiuh-front` (`v2.2.0`)

Aplicación web y **PWA** de **DolyNation**, plataforma académica de
comprensión lectora contextual asistida por inteligencia artificial. Construida
con **Next.js `16.4.6`** (App Router), **React `19.3.1`** y **Tailwind CSS 4**.

> El backend vive en
> [`dolynation-atl-back`](https://github.com/DolyLanguagesORG/dolynation-atl-back),
> la landing pública en
> [`dolynation-tetl-landing`](https://github.com/DolyLanguagesORG/dolynation-tetl-landing),
> la infraestructura y el schema en
> [`dolynation-tlalli-infra`](https://github.com/DolyLanguagesORG/dolynation-tlalli-infra)
> y la documentación central en
> [`dolynation-ehecatl-docs`](https://github.com/DolyLanguagesORG/dolynation-ehecatl-docs).

## Stack y capacidades (`v2.2.0`)

- **Framework**: Next.js `16.4.6` (App Router, Turbopack, `output: 'standalone'`)
- **UI y tema**: React `19.3.1`, Tailwind CSS 4, Flowbite (`flowbite-react`) y tema Blanco y Negro editorial (`Newsreader`, `Geist`, `Geist Mono`)
- **Lenguaje y calidad**: TypeScript 5 estricto, ESLint 9 (`eslint-config-next`), Jest + React Testing Library y Playwright (Chromium)
- **Seguridad BFF y Auth**:
  - Proxy BFF (`/api/v1/[...path]/route.ts`) con cookies `HttpOnly; SameSite=Lax` (`doly_refresh`, `doly_mfa_challenge`)
  - Defensa CSRF en mutaciones (`src/lib/server/bff-csrf.ts` validando `Origin`, `Referer` y `Sec-Fetch-Site` → HTTP `403 RESOURCE_FORBIDDEN` + `Vary: Origin`)
  - OAuth PKCE (Google y Microsoft Entra ID), Cloudflare Turnstile y bloqueo OAuth para `admin`
  - **MFA TOTP (RFC 6238)** con código QR SVG puro (`TotpQrCode`), 8 códigos de respaldo, reto 2FA para login y OAuth, y gestión de **sesiones activas por dispositivo** en `/profile`
  - **Recuperación de contraseña multi-canal**: soporte completo en `/forgot-password` y `/profile` para correo electrónico, pregunta secreta, **SMS** y **llamada telefónica** (`/auth/recovery/*`)
- **Experiencia de estudio e idioma**:
  - Internacionalización completa en **4 idiomas** (`es`, `en`, `fr`, `it`)
  - Generador (`/generate`), visor inmersivo con diccionario contextual (`/readings/[id]`), evaluación con rúbrica (`/readings/[id]/evaluate`), resultados (`/readings/[id]/result`), glosario personal (`/glossary`) e historial (`/history`)
  - **Amigos y rachas compartidas** (`/friends`, `/friends/invite/[token]`) con privacidad de notas
  - **PWA e integración offline** (Serwist `/serwist/[path]`, `/offline`, banners y sincronización automática con `evaluation_operation_id`)
  - **Recorridos guiados in-app** (Tour de bienvenida y hub *Ayuda y tutoriales*)
  - **Suscripciones Stripe y Panel Admin** (`/select-plan`, `/billing/return`, `/admin`)

## Requisitos

- Node ≥ 22
- npm ≥ 11

## Variables de entorno y arranque local

1. **Copia la plantilla de variables de entorno:**

   ```bash
   cp .env.example .env.local
   ```

2. **Variables definidas en [`.env.example`](./.env.example):**

   | Variable | Requerida | Ejemplo | Descripción |
   | --- | --- | --- | --- |
   | `BACKEND_INTERNAL_URL` | Sí | `http://localhost:3333/api/v1` | URL del backend NestJS consumida solo en el servidor por el proxy BFF (`/api/v1/*`) |
   | `NEXT_ALLOWED_DEV_ORIGINS` | Solo dev proxy | `**.dolynation.app` | Orígenes permitidos para `_next/*` y HMR en `next dev` |
   | `ENABLE_DESIGN_SYSTEM` | Opcional | `true` | Habilita `/design-system` en build de producción cuando vale `"true"` (activa por defecto en dev) |
   | `SITE_URL` | Opcional | `https://play.dolynation.app` | URL canónica para Open Graph, `robots.txt` y `sitemap.xml` (si falta, usa cabeceras `X-Forwarded-*`) |

   - **Fuera de Docker:** usa `BACKEND_INTERNAL_URL=http://localhost:3333/api/v1`.
   - **Dentro de Docker Compose (`dolynation-tlalli-infra`):** usa `http://backend:3333/api/v1`. Si dejas `http://backend:3333/...` corriendo fuera de Docker, el proxy responderá `503 SERVICE_UNAVAILABLE`.

3. **Instala dependencias e inicia en desarrollo:**

   ```bash
   npm ci
   npm run dev
   ```

   Abre <http://localhost:3000>.

4. **Verifica calidad, pruebas y compilación:**

   ```bash
   npm run verify
   npm test
   npm run test:e2e
   npm run build
   ```

## Scripts

| Script | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo (`next dev`) |
| `npm run build` | Genera `version.json` y compila build de producción (`next build`) |
| `npm run start` | Sirve el build compilado (`next start`) |
| `npm run lint` | Ejecuta ESLint sobre el proyecto |
| `npm run typecheck` | Genera tipos de rutas (`next typegen`) y corre `tsc --noEmit` |
| `npm run verify` | Ejecuta `lint` + `typecheck` |
| `npm test` | Suite unitaria y de componentes con Jest + React Testing Library (`66` suites, `318` tests) |
| `npm run test:watch` | Jest en modo watch |
| `npm run test:e2e` | Suite E2E en navegador Chromium con Playwright (`17` specs activos = `60` tests contra Next.js real, incl. `password-recovery.spec.ts`) |
| `npm run test:e2e:live` | Ejecuta `e2e/live-backend.spec.ts` contra un backend real (`E2E_TARGET=backend`) |
| `npm run generate-version` | Genera metadatos de versión (`scripts/generate-version-json.mjs`) |

## Estructura principal (`src/`)

```text
src/
├── app/
│   ├── api/
│   │   ├── v1/[...path]/          # Proxy BFF hacia BACKEND_INTERNAL_URL + validación CSRF + cookies HttpOnly
│   │   └── auth/oauth/[provider]/ # Flujo OAuth PKCE y callbacks Google / Microsoft
│   ├── login/, register/, verify-email/, forgot-password/, reset-password/
│   ├── select-plan/, setup-preferences/, billing/return/
│   ├── page.tsx, generate/, history/, glossary/, offline/
│   ├── readings/[id]/ (visor, /evaluate, /result)
│   ├── friends/ (lista, [friendId], invite/[token])
│   ├── profile/ (perfil, racha, idiomas/categorías, suscripción, MFA TOTP, recuperación multi-canal, sesiones activas)
│   ├── admin/ (usuarios, /requests, /users/[id])
│   ├── privacy/, terms/, support/, design-system/, version/, serwist/[path]/
│   └── layout.tsx, globals.css, error.tsx, loading.tsx, not-found.tsx
├── components/
│   ├── auth/                      # Route guards, OAuth, TotpQrCode (SVG), session-history-guard
│   ├── billing/                   # Modales Stripe Elements
│   ├── friends/                   # Tarjetas sociales y rachas compartidas
│   ├── layout/                    # AppShell, Header, Sidebar, LocaleSelector, VersionBadge
│   ├── legal/                     # Vistas legales parametrizadas por idioma
│   ├── pwa/                       # Instalación PWA, estado offline y cola de sincronización
│   ├── security/                  # Turnstile + pruebas XSS
│   ├── study/                     # Selectores de idiomas y categorías
│   ├── tour/                      # Motor de recorridos guiados y centro de ayuda
│   └── ui/                        # Sistema de diseño accesible en Blanco y Negro
├── context/                       # AuthProvider (accessToken en memoria + reto MFA)
├── hooks/                         # Hooks compartidos
├── i18n/                          # Locales es, en, fr, it + textos legales multi-idioma
└── lib/                           # httpClient, auth-token-store, cola offline y helpers de servidor (bff-csrf, auth-cookies)
```

## Cómo agregar una vista nueva

1. Crea `src/app/<ruta>/page.tsx`. `RootLayout` envuelve las vistas dentro de `AppShell` (`Header`, `Sidebar`, `Footer`) y aplica `RouteAccessGuard`.
2. Usa `Container` y los componentes base de `@/components/ui`, asignando `id="main-heading" tabIndex={-1}` al `<h1>` principal para conservar la accesibilidad del enlace de salto.
3. Consume la API mediante `httpClient` (`@/lib`) discriminando errores por `error.code` (`ErrorCode`) y evitando `dangerouslySetInnerHTML`.

## CI/CD

Workflows activos en `.github/workflows/`:

| Workflow | Checks | Qué valida |
| --- | --- | --- |
| `ci-frontend.yml` | `workflow-lint`, `lint`, `typecheck`, `unit`, `e2e`, `build` | Sintaxis de workflows, ESLint, `version.test.mjs`, `tsc --noEmit`, Jest con reporte de cobertura (`frontend-coverage`), Playwright Chromium (`60` tests) + `check-no-real-keys.sh` y `next build` |
| `build-images.yml` | Imagen Docker | Publica imagen en GHCR tras merge en `develop` |
| `deploy-dev.yml` | Despliegue dev | Autodespliegue a `dev` (VPN) |
| `pr-title.yml` | `pr-title`, `pr-target` | Título Conventional Commit del PR y ramas base/origen |
| `pr-labels.yml` | `pr-labels` | Propaga etiquetas `sprint-*` y `area:*` del issue |
| `kanban.yml` | Sincronizar tablero | Actualiza el Project de la organización |
| `release-guard.yml` / `release-please.yml` | Versionado y guardas | Release semántico y validaciones de entrega |

## Documentación y Convenciones

- Política de pruebas: [`PLAN-DE-PRUEBAS.md`](https://github.com/DolyLanguagesORG/dolynation-ehecatl-docs/blob/develop/plan/PLAN-DE-PRUEBAS.md)
- Reporte de QA y seguridad: [`QA-SEGURIDAD.md`](https://github.com/DolyLanguagesORG/dolynation-ehecatl-docs/blob/develop/plan/QA-SEGURIDAD.md)
- Manual de usuario: [`MANUAL-DE-USUARIO.md`](https://github.com/DolyLanguagesORG/dolynation-ehecatl-docs/blob/develop/manual/MANUAL-DE-USUARIO.md)
- Convenciones locales y centrales: [`docs/conventions/README.md`](./docs/conventions/README.md) y
  [`dolynation-ehecatl-docs/conventions/`](https://github.com/DolyLanguagesORG/dolynation-ehecatl-docs/tree/develop/conventions)

## License

`UNLICENSED`. El repositorio es público, pero no se ha definido una licencia
abierta, así que todos los derechos quedan reservados.
