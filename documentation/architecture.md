# Arquitectura del proyecto

## Componentes

```text
Navegador / Android / iOS
          |
          v
   Frontends Vite
  web React / móvil Ionic
          |
          v
     API NestJS
          |
          +--> playa_honda_app (lectura y escritura)
          |
          +--> wevjwbte_playahon_data (solo lectura)
```

## Backend

La API utiliza:

- NestJS 12.
- TypeORM.
- MySQL 8.
- JWT.
- Validación de DTO.
- Helmet y CORS.
- Limitación de solicitudes.
- Swagger fuera de producción.

La aplicación arranca en `src/main.ts` y escucha `HOST` y `PORT`.

## Base propia

`playa_honda_app` contiene usuarios, sesiones, roles, permisos, noticias,
incidentes, visitantes, quejas, sugerencias, observaciones, subidas y registros
de servicios.

Las tablas se crean mediante migraciones TypeORM. No se usa `synchronize`.

## Base original

`wevjwbte_playahon_data` es una conexión separada:

- Solo admite consultas de lectura.
- No carga entidades.
- No ejecuta migraciones.
- La API limita SQL a operaciones parametrizadas.

El backend nunca debe tener permisos de escritura sobre esta base.

## Frontends

- `frontend/playa-honda-web`: panel React para navegador.
- `frontend/playa-honda-mobile`: aplicación Ionic con compilación web,
  Capacitor Android e integración preparada para Playwright.

Ambos usan `VITE_API_BASE_URL`. En producción debe apuntar a una URL HTTPS
completa o a un proxy `/api/v1`.

## Archivos

Las evidencias se almacenan localmente en `UPLOAD_DIR`. El sistema de archivos
debe ser persistente en producción. El modelo permite distinguir entre
almacenamiento local y S3, aunque el backend actual implementa almacenamiento
local.
