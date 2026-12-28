# Instalación y ejecución

## Requisitos

- Node.js 22 o superior (probado con el runtime actual del proyecto).
- MySQL 8 o MariaDB 10.11 local.
- Bases `playa_honda_app` (aplicación) y la base original de la intranet (solo lectura).

## Pasos

```bash
npm install
cp .env.example .env
# Ajusta las variables de entorno
npm run db:migrate
npm run db:seed
npm run start:dev
```

La API escucha en `HOST:PORT` (por defecto `127.0.0.1:3000`). Swagger: `http://localhost:3000/api/docs`.

## Variables principales

- Servidor: `NODE_ENV`, `PORT`, `HOST`, `CORS_ORIGINS`, `SWAGGER_ENABLED`, `TRUST_PROXY_HOPS`, `THROTTLE_TTL_MS`, `THROTTLE_LIMIT`.
- Base de aplicación: `DB_APP_HOST`, `DB_APP_PORT`, `DB_APP_USER`, `DB_APP_PASSWORD`, `DB_APP_NAME`.
- Base original: `DB_ORIGINAL_HOST`, `DB_ORIGINAL_PORT`, `DB_ORIGINAL_USER`, `DB_ORIGINAL_PASSWORD`, `DB_ORIGINAL_NAME`.
- JWT: `JWT_ACCESS_SECRET`, `JWT_ACCESS_TTL_SECONDS`, `JWT_REFRESH_TTL_DAYS`, `JWT_ISSUER`, `JWT_AUDIENCE`.
- Archivos: `UPLOAD_DIR` (por defecto `storage/uploads`), `UPLOAD_MAX_SIZE_BYTES` (por defecto 5 MiB, entre 1 KiB y 25 MiB).
- Firebase (opcional): `FIREBASE_ENABLED`, `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`.

## Comprobaciones

```bash
npm run build
npm run lint
npm test
npm run test:e2e
```

## Acceso desde dispositivos

- Navegador local: `localhost`.
- Emulador Android: `10.0.2.2` para llegar al host Windows.
- Dispositivo físico: IP LAN del equipo Windows. Usa `HOST=0.0.0.0` y abre el puerto en el firewall. Añade el origen a `CORS_ORIGINS`.
