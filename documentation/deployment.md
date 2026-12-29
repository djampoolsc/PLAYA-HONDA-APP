# Despliegue

## Opciones recomendadas

### Opción A: Oracle Cloud Always Free

Adecuada para una operación permanente sin suscripción mensual.

Instale:

- Ubuntu.
- Node.js.
- PM2 o systemd.
- MySQL o MariaDB.
- Nginx.
- Certificado TLS.

Servicios:

```text
Internet
  -> Nginx HTTPS
     -> frontend web estático
     -> proxy /api/v1 a 127.0.0.1:3000
NestJS
  -> playa_honda_app
  -> base original por VPN
```

Ventajas:

- Servidor siempre disponible.
- Base y archivos persistentes.
- Una sola máquina puede alojar todo.

Pendientes operativos:

- El VM puede requerir disponibilidad de capacidad.
- Configurar firewall y copias.
- Configurar renovación TLS.
- Mantener actualizaciones del sistema.

### Opción B: Cloudflare Pages y Railway

Adecuada para demostraciones.

- Publicar `frontend/playa-honda-web/dist` en Cloudflare Pages.
- Ejecutar NestJS en Railway.
- Crear o montar MySQL.
- Conectar la base original mediante VPN.

Antes de usar:

- Revisar límites y facturación actuales.
- Configurar volumen persistente para archivos.
- Configurar todas las variables de entorno.
- Usar una URL HTTPS pública.

### Opción C: Render + TiDB Cloud Starter + Cloudflare Pages (gratis)

Adecuada para pruebas y demostraciones sin costo.

- API: `backend/playa-honda-api/render.yaml` crea el servicio gratuito en Render.
  - Build: `npm ci --include=dev && npm run build`.
  - Start: `node dist/main`.
  - Health check: `/api/v1/health`.
  - Las variables con `sync: false` se completan en el panel de Render.
- Base de datos: TiDB Cloud Starter (MySQL compatible, 5 GiB gratis, TLS obligatorio,
  puerto 4000). Crear dos bases en el mismo clúster: `playa_honda_app` y una copia de
  `wevjwbte_playahon_data`. La API se conecta con `DB_SSL=true`.
  - Aiven MySQL gratuito se retiró el 21 de diciembre de 2026.
  - TiDB no es MySQL exacto: hay que probar las consultas a la base original.
- Web y app móvil: `wrangler.jsonc` en cada frontend publica las rutas de React
  en Cloudflare (Pages o Workers Builds).
  Build: `npm run build`; comando de deploy: `npx wrangler deploy`;
  carpeta de salida: `dist`.
  - `wrangler.jsonc` declara `assets` y `not_found_handling:
    "single-page-application"`. Con eso las rutas de React se sirven con
    `index.html` sin archivo `_redirects`.
  - `wrangler.jsonc` evita que Wrangler configure el proyecto solo y agregue
    dependencias (como `@cloudflare/vite-plugin`). Esa configuración automática
    falla con `undici` en Node 22.12.0.
  - El campo `name` de `wrangler.jsonc` debe coincidir con el nombre del Worker
    en Cloudflare. Web: `playa-honda-app`. Móvil: `playa-honda-mobile`.
- Variables de los frontends: ver `.env.production.example` en cada uno
  (`VITE_API_MODE=http` en móvil y `VITE_API_BASE_URL` con la URL de Render).
- Migraciones y semillas: el plan gratuito de Render no tiene consola ni comandos
  previos. Se ejecutan desde una PC con las variables `DB_APP_*` apuntando a TiDB
  y `DB_SSL=true`:

```bash
cd backend/playa-honda-api
DB_APP_HOST=<host> DB_APP_PORT=4000 DB_APP_USER=<usuario> DB_APP_PASSWORD=<clave> \
DB_APP_NAME=playa_honda_app DB_SSL=true npm run db:migrate
DB_APP_HOST=<host> DB_APP_PORT=4000 DB_APP_USER=<usuario> DB_APP_PASSWORD=<clave> \
DB_APP_NAME=playa_honda_app DB_SSL=true npm run db:seed
```

Límites del plan gratuito:

- El servicio se suspende tras 15 minutos sin uso; la primera petición tarda
  entre 30 y 60 segundos.
- Los archivos locales (`UPLOAD_DIR`) son temporales.
- Render gratuito tiene 512 MB de RAM y 0.1 CPU; mantener `DB_CONNECTION_LIMIT` bajo.
- TiDB Cloud Starter tiene 5 GiB y 50 millones de unidades de solicitud al mes.

### Opción D: Servidor local

Adecuada si ya existe infraestructura en la intranet.

- Ejecutar NestJS y MySQL en el servidor.
- Exponer mediante Cloudflare Tunnel o VPN.
- Mantener la base original sin exposición directa.

## Despliegue web

```powershell
Set-Location frontend/playa-honda-web
npm ci
npm run build
```

Suba el contenido de `dist/` al hosting estático o configure el proveedor para
ejecutar `npm run build` y publicar `dist`.

Configure `VITE_API_BASE_URL=https://api.example.com/api/v1`.

## Despliegue backend

```powershell
Set-Location backend/playa-honda-api
npm ci
npm run build
npm run db:migrate
npm run db:seed
npm run start:prod
```

El comando anterior permite verificar manualmente. En producción use systemd,
PM2 o el gestor del proveedor.

Ejecute salud:

```text
GET /api/v1/health
GET /api/v1/health/ready
```

El readiness debe devolver `200` solo si las dos bases responden.

## Base original

No abra el puerto 3306 de la intranet a Internet.

Opciones seguras:

- Tailscale o WireGuard.
- VPN del proveedor.
- Túnel privado entre el backend y MySQL.

Otorgue al usuario remoto solo `SELECT` sobre las tablas necesarias.

## App móvil

Para publicar como PWA:

1. Compilar `frontend/playa-honda-mobile`.
2. Publicar `dist/` en HTTPS.
3. Configurar `VITE_API_MODE=http`.
4. Configurar la URL pública de la API.

Para Android:

- Generar APK mediante Android Studio o CI.
- Distribuir dentro de la organización.
- Evitar publicar secretos dentro de `dist/`.

Para iOS:

- Requiere Apple Developer para distribución pública.

## Producción mínima

1. Copias regulares de `playa_honda_app`.
2. Copias de `UPLOAD_DIR`.
3. Certificados TLS válidos.
4. Firewall con solo puertos 80 y 443 públicos.
5. Usuario SQL sin permisos administrativos para la API.
6. JWT y Firebase fuera del repositorio.
7. Swagger deshabilitado.
8. Registro y monitoreo.
