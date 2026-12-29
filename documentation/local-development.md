# Desarrollo local

## Requisitos

- Node.js compatible con el proyecto.
- npm.
- Docker Desktop para MySQL local.
- Acceso opcional a la base original mediante VPN o red local.

## Backend

```powershell
Set-Location backend/playa-honda-api
npm install
Copy-Item .env.example .env
npm run start:dev
```

El `.env` existente puede servir como base, pero configure primero la base propia
y la base original.

## Base propia

```powershell
Set-Location database
Copy-Item .env.example .env
docker compose --env-file .env up -d

Set-Location ..\backend\playa-honda-api
npm run db:migrate
npm run db:seed
```

Prueba rápida:

```powershell
Invoke-RestMethod http://127.0.0.1:3000/api/v1/health
Invoke-RestMethod http://127.0.0.1:3000/api/v1/health/ready
```

El prefijo real es `/api/v1`.

## Frontend web

```powershell
Set-Location frontend/playa-honda-web
npm install
npm run dev
```

La aplicación usa el puerto definido por Vite. El proxy reenvía `/api` al backend
local.

## Frontend móvil

```powershell
Set-Location frontend/playa-honda-mobile
npm install
npm run dev
```

Para producción móvil configure `VITE_API_MODE=http` y una
`VITE_API_BASE_URL=https://.../api/v1`.
