# Endpoints de la API

Prefijo global: `/api/v1`. Swagger: `/api/docs`.

Todas las respuestas usan `{ success, message, data }`. Los errores usan `{ success: false, message, statusCode, errors? }`. Los listados incluyen `items` y `meta` (`page`, `limit`, `total`, `totalPages`, `hasNextPage`, `hasPreviousPage`).

## Salud

- `GET /health`, `GET /health/ready`

## Autenticación

- `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`
- `GET /auth/profile`
- `POST /auth/forgot-password`, `POST /auth/reset-password`

## Usuarios, roles y permisos

- `GET /users/me`, `PATCH /users/me`
- `GET /users`, `GET /users/:id`, `PATCH /users/:id/role`, `PATCH /users/:id/status`
- `GET /roles`, `POST /roles`, `PATCH /roles/:id`, `PUT /roles/:id/permissions`, `DELETE /roles/:id`
- `GET /permissions`

## Propiedades, recibos y servicios

- `GET /properties`, `GET /properties/:id`, `GET /properties/:id/owners`
- `GET /properties/links`, `POST /properties/links`, `DELETE /properties/links/:id`
- `GET /receipts`, `GET /receipts/:id`
- `GET /services/water`, `GET /services/electricity` (historial de la base original unido con las lecturas registradas en la app)
- `POST /services/readings` (permiso `services.record`; registro de luz y agua por QR de propiedad)
- `GET /services/readings` (permiso `services.manage`; listado unido del historial original en solo lectura y las lecturas de la app, con `source`: `original` | `app`), `GET /services/readings/property/:propertyCode` (permiso `services.record`)
- `GET /services/readings/:id`, `PATCH /services/readings/:id`, `DELETE /services/readings/:id` (permiso `services.manage`; CRUD de lecturas registradas en la app desde la web de administración)

## Invitados

- `POST /visitors`, `GET /visitors`, `GET /visitors/:id`, `PATCH /visitors/:id`
- `POST /visitors/:id/cancel`, `POST /visitors/validate-qr`

## Noticias

- `GET /news`, `GET /news/:id`
- `POST /news`, `PATCH /news/:id`, `DELETE /news/:id` (baja lógica)

## Reclamos, observaciones, recomendaciones e incidencias

- Reclamos: `POST /complaints`, `GET /complaints`, `GET /complaints/:id`, `PATCH /complaints/:id`, `POST /complaints/:id/updates`, `POST /complaints/:id/attachments`
- Observaciones: `POST /observations`, `GET /observations`, `GET /observations/:id`, `PATCH /observations/:id`, `POST /observations/:id/updates`, `POST /observations/:id/attachments`
- Recomendaciones: `POST /suggestions`, `GET /suggestions`, `GET /suggestions/:id`, `PATCH /suggestions/:id`, `POST /suggestions/:id/attachments`
- Incidencias: `POST /incidents`, `GET /incidents`, `GET /incidents/:id`, `PATCH /incidents/:id/status`, `POST /incidents/:id/updates`, `POST /incidents/:id/attachments`

## Archivos

- `POST /uploads` (multipart, campo `file`, permiso `uploads.create`)
- `GET /uploads/:id/download` (binario; dueño o gestor)
- Evidencias: `POST /{complaints|observations|suggestions|incidents}/:id/attachments` con `{ "fileId": 1 }`

## Notificaciones

- `GET /notifications` (propias; filtros `isRead`, `type`, `search`; orden `createdAt`, `readAt`, `title`; incluye `unreadCount`)
- `PATCH /notifications/:id/read` (propias, idempotente)
- `POST /notifications/devices` (registro o actualización del dispositivo del usuario)
- `POST /notifications` (permiso `notifications.manage`; crea la notificación y prepara el push)

## Auditoría

- `GET /audit-logs` (permiso `audit.read`; filtros `module`, `action`, `userId`, `entityType`, `entityId`, `from`, `to`, `search`)

Los detalles de cada DTO y respuesta están en Swagger (`/api/docs`).
