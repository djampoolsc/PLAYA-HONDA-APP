# Arquitectura

Backend NestJS de Playa Honda. API REST con prefijo global `/api/v1` y documentación Swagger en `/api/docs`.

## Capas

- `src/config`: configuración tipada con `@nestjs/config`, validación de variables de entorno al arrancar.
- `src/database/app`: conexión de escritura `APP_CONNECTION` (base `playa_honda_app`) con entidades, migración inicial y seeds.
- `src/database/original`: conexión de solo lectura a la base original de la intranet. Las consultas usan SQL controlado y parámetros.
- `src/integrations/original-database`: servicios de consulta a propiedades, recibos, servicios y noticias originales.
- `src/integrations/firebase`: estado de Firebase Cloud Messaging y envío de push por tokens FCM. Sin credenciales, los envíos se marcan como omitidos.
- `src/modules`: módulos de negocio (auth, users, properties, receipts, services, visitors, news, complaints, observations, suggestions, incidents, uploads, notifications, audit, health).
- `src/common`: decoradores, guards, filtros, interceptores, utilidades de paginación y constantes.
- `src/modules/cases`: piezas compartidas por reclamos, observaciones, recomendaciones e incidencias (evidencias, propiedad asociada, mappers).

## Flujo de una petición

1. Middleware de registro con `requestId`.
2. `ThrottlerGuard` (límite por IP configurable).
3. `JwtAuthGuard`: exige token de acceso salvo rutas `@Public`.
4. `RolesGuard` y `PermissionsGuard`: comprueban rol y permisos del usuario.
5. `ValidationPipe` global: whitelist, rechazo de campos desconocidos y transformación de DTO.
6. Controlador y servicio. Los servicios limitan los datos a las propiedades y registros autorizados del usuario.
7. `TransformInterceptor` envuelve la respuesta: `{ success: true, message, data }`.
8. `AllExceptionsFilter` devuelve errores: `{ success: false, message, statusCode, errors? }`. Los errores de Multer se convierten en 400.

## Archivos

`UploadsModule` guarda los archivos en disco local (`UPLOAD_DIR`) con nombre aleatorio y extensión derivada del MIME permitido. El flujo de evidencias tiene dos pasos: `POST /uploads` y `POST /{complaints|observations|suggestions|incidents}/:id/attachments` con `{ fileId }`. `storagePath` no se expone nunca.

## Notificaciones

`NotificationsModule` registra dispositivos, lista las notificaciones propias, marca leídas y permite a quien tiene `notifications.manage` crear y enviar notificaciones a un usuario. Cada envío registra un intento por dispositivo en `notification_deliveries` (`SENT`, `FAILED` o `SKIPPED`).

## Auditoría

`AuditService.record()` guarda usuario, acción, módulo, entidad, descripción, metadatos y contexto de la petición. No guarda contraseñas, tokens ni datos sensibles. `GET /audit-logs` permite consultar los registros con permiso `audit.read`.
