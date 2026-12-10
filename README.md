# Gusto · Cartas digitales en vídeo

Plataforma multirestaurante: cada restaurante tiene una carta pública en `/carta/<slug>`. El comensal la abre desde un QR sin iniciar sesión y puede ver el vídeo de cada plato en un visor vertical a pantalla completa.

- **Stack:** Next.js 16 (App Router) + React 19 + TypeScript, Supabase (Postgres, Auth y Storage), Playwright.
- **Alcance v1:** landing comercial, carta pública (cuadrícula 2×2 o franjas), visor de reels, panel del restaurante (`/admin`) y panel general (`/superadmin`). Quedan fuera pedidos, pagos, reservas y TPV.

## Rutas

| Ruta | Quién | Qué |
|---|---|---|
| `/` | Público | Landing: «Tu carta, en vídeo», formatos, recorrido QR → vídeo y formulario de demo (se guarda en `demo_requests`) |
| `/carta/[slug]` | Público | Carta del restaurante (solo restaurantes activos y platos publicados) |
| `/api/public/carta/[slug]` | Público | La misma carta en JSON |
| `/acceso` | Admins | Inicio de sesión (no hay registro público) |
| `/admin`, `/admin/[id]` | Admin del restaurante | Diseño, categorías, platos, subida de medios, enlace y QR |
| `/superadmin` | Propietario | Alta de restaurantes, activar/desactivar, invitar/revocar admins, solicitudes de demo |
| `/api/qr/[slug]` | Admins | QR en PNG o SVG (`?format=svg`) de la URL pública |

## Arranque en local (paso a paso)

> La app **no está desplegada**: `http://localhost:3000` solo funciona en tu ordenador **mientras `npm run dev` está en marcha**.

### Requisitos (instálalos una vez)
| Programa | Versión | Cómo comprobarlo |
|---|---|---|
| [Node.js](https://nodejs.org) (LTS) | 20.9 o superior | `node -v` |
| [Docker Desktop](https://www.docker.com/products/docker-desktop/) | cualquiera reciente, **abierto** y con «Engine running» | `docker info` |
| Git | cualquiera | `git --version` |

Supabase **no** hay que instalarlo: viene como dependencia del proyecto y corre dentro de Docker.

### Instalación
```bash
git clone https://github.com/Marcos-Marbla/nfc.git
cd nfc
git checkout carta-video-v1     # mientras el PR #1 no esté fusionado
npm install
npm run setup                   # arranca Supabase, crea .env.local, carga las cartas demo y el propietario
npm run dev                     # deja esta terminal abierta
```
Abre:
- Landing: http://localhost:3000
- Carta de ejemplo: http://localhost:3000/carta/brasa-y-sal (cuadrícula) y http://localhost:3000/carta/huerta-viva (franjas)
- Panel: http://localhost:3000/acceso → `propietario@gusto.local` / `Propietario-2026!` (cuenta solo local; cámbiala en `.env.local` y repite `npm run setup`)

`npm run setup` **reinicia la base de datos local** (borra lo que hayas creado en local). La primera vez tarda unos minutos porque Docker descarga las imágenes de Supabase. Para apagarlo todo: `Ctrl+C` en la terminal de `npm run dev` y `npm run db:stop`.

### Si algo falla
| Síntoma | Causa y solución |
|---|---|
| El navegador dice «No se puede acceder a este sitio» en localhost:3000 | `npm run dev` no está en marcha. Ejecútalo y deja la terminal abierta. |
| `Docker no responde` | Abre Docker Desktop y espera a «Engine running». En Windows, Docker Desktop necesita WSL 2 activado (el instalador lo ofrece). |
| `port is already allocated` / `address already in use` | Otro Supabase u otro programa usa los puertos 55320‑55329: `npx supabase stop --all` y repite `npm run setup`. |
| `Falta la variable de entorno …` | No existe `.env.local`: ejecuta `npm run setup`. |
| La carta sale «no disponible» | No se cargaron los datos demo: `npm run setup`. |
| Las fotos no cargan tras reiniciar el ordenador | Supabase se paró con Docker: `npm run db:start` y luego `npm run dev`. |

### Configuración manual (alternativa a `npm run setup`)
```bash
npm run db:start                 # Supabase local en Docker
npx supabase status -o env       # copia ANON_KEY y SERVICE_ROLE_KEY
cp .env.example .env.local       # y rellena las claves, OWNER_EMAIL y OWNER_PASSWORD
npm run db:reset                 # aplica supabase/migrations
npm run owner:create             # cuenta de administrador general
npm run seed:demo                # cartas demo
npm run dev
```

> Los puertos de Supabase local están en `553xx` (API `55321`, BD `55322`) en `supabase/config.jsonc`.

### Cuenta de propietario (administrador general)
`npm run owner:create` usa la clave de servicio para crear la cuenta `OWNER_EMAIL` (o promover una existente) e insertarla en `platform_owners`. Ninguna ruta pública ni la API puede conceder ese rol: la tabla no tiene política de escritura para usuarios y el registro público está desactivado (`enable_signup: false`).

### Publicar la primera carta
1. Entra en `/acceso` con la cuenta de propietario y ve a **Administración general**.
2. Crea el restaurante con nombre y slug. El slug es la URL `/carta/<slug>` y no se puede cambiar después, para no romper los QR impresos.
3. En la ficha del restaurante, **Invitar y asignar**: si el email no tiene cuenta, se genera un enlace de invitación de un solo uso. **Debes enviarlo tú**: la app no envía emails. La persona lo abre, crea su contraseña y entra en su panel.
4. En **Gestionar carta**: logotipo, colores y formato; crea categorías; crea platos con foto, o vídeo y portada, y márcalos como *Publicado*.
5. Descarga el QR (PNG o SVG) desde «Enlace y QR».

## Modelo de datos (`supabase/migrations`)

- `restaurants`: slug único y estable, colores, `layout` (`grid` o `strips`), `is_active`, moneda.
- `restaurant_members`: asignación usuario ↔ restaurante. `platform_owners`: propietarios.
- `categories` y `dishes`: `position` para el orden y `status` (`draft`, `published` o `hidden`). El precio va en `price_cents` (unidad mínima). Claves foráneas compuestas `(restaurant_id, id)` impiden asignar una categoría o un medio de otro restaurante.
- `allergens` es `null` si el restaurante no lo ha declarado, y entonces la carta muestra «Consulta al personal del restaurante». Un `[]` significa que el restaurante declara que no hay alérgenos. `dietary_tags`, `nutrition` y `nutrition_basis` (`per_serving` o `per_100g`) van por separado. Nada se deduce del nombre ni de la descripción.
- `media`: archivos en el bucket privado `menu-media`, bajo la ruta `<restaurant_id>/<uuid>.<ext>`.
- `demo_requests`: solicitudes de la landing.

## Seguridad y permisos

La autorización se aplica en tres capas:
1. **Servidor (Next):** cada página y cada *server action* llama a `requireMember(restaurantId)` o a `requireOwner()`, que consultan la base de datos (`is_member`, `is_owner`). El cliente nunca decide.
2. **Base de datos (RLS):** todas las tablas tienen RLS. Los miembros solo ven y modifican filas de sus restaurantes. Solo el propietario crea restaurantes, asigna admins y cambia `is_active` (lo exige un trigger). El slug es inmutable. El rol anónimo no lee ninguna tabla: la carta pública sale de la función `public_menu(slug)`, que solo devuelve restaurantes activos y platos publicados.
3. **Storage:** el bucket es privado. Los miembros leen y escriben solo en su carpeta. El público solo puede obtener URLs firmadas de medios referenciados por un plato publicado (o del logotipo) de un restaurante activo (`is_public_media`).

**Limitación conocida:** una URL firmada sigue funcionando hasta que caduca (1 h) aunque el plato se oculte o la carta se desactive después de firmarla. Las URLs nuevas se deniegan al instante.

## Pruebas

```bash
PW_CHROME_PATH=/usr/bin/google-chrome npm run test:e2e   # o sin PW_CHROME_PATH tras `npx playwright install chromium`
```
`e2e/global-setup.ts` recarga las cartas demo y crea cuentas de prueba con contraseñas conocidas: **ejecuta los tests solo contra Supabase local**, nunca contra producción. Los recorridos corren en dos proyectos: **móvil** (Pixel 7) y **escritorio** (1366×860). Resultados de la última ejecución: [`docs/RESULTADOS-PRUEBAS.md`](docs/RESULTADOS-PRUEBAS.md).

## Medios de demostración

Los medios de `demo-assets/` (fotos, portadas y vídeos de 6 s) son **ilustraciones generadas por código** (`scripts/demo-media/generate.py`), sin material de terceros. No son fotografía real: sustitúyelos por fotos y vídeos del restaurante antes de enseñar la demo a clientes.

## Pendiente de configurar para producción

- **Proyecto Supabase en la nube:** `npx supabase link` y `npx supabase db push`. Copia la URL, la clave anon y la clave de servicio al hosting. En Auth, desactiva *Allow new users to sign up* y añade `https://tu-dominio/auth/confirm` a *Redirect URLs*.
- **SMTP en Supabase Auth**, solo si quieres el email de «¿Has olvidado la contraseña?» (las invitaciones se comparten por enlace). Plantilla de recuperación con `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/admin/cuenta`.
- **Dominio y hosting** (por ejemplo, Vercel) con `NEXT_PUBLIC_SITE_URL` definitivo **antes de imprimir QR**.
- **Aviso por email de nuevas solicitudes de demo:** ahora solo se guardan en la base de datos y se ven en `/superadmin`.
- **Antispam** del formulario de demo (ahora solo tiene un campo trampa) y rate limiting.
- **Transcodificación y compresión de vídeo:** se sirve el archivo tal como se sube (máx. 100 MB). Para producción conviene un pipeline (Mux, Cloudflare Stream o ffmpeg en un worker) o pedir MP4 H.264 vertical ligero.
- **Textos legales** (privacidad y cookies) de la landing.
