# Base de datos

## Conexiones

- **Aplicación** (`APP_CONNECTION`): MySQL/MariaDB `playa_honda_app`. Lectura y escritura. Variables `DB_APP_*`.
- **Original** (`ORIGINAL_CONNECTION`): base de la intranet, solo lectura. Variables `DB_ORIGINAL_*`. Detalles en `original-database.md`.

`DB_CONNECTION_LIMIT`, `DB_RETRY_ATTEMPTS` y `DB_RETRY_DELAY_MS` controlan el pool y los reintentos.

## Entidades de la aplicación

- Seguridad: `Role`, `Permission`, `RolePermission`, `User`, `Session`, `PasswordResetToken`.
- Propiedades: `PropertyLink`.
- Invitados: `Visitor`.
- Noticias: `News`.
- Casos: `Complaint`, `ComplaintUpdate`, `Observation`, `ObservationUpdate`, `Suggestion`, `Incident`, `IncidentUpdate`.
- Archivos: `Upload`, `UploadAttachment`.
- Notificaciones: `Notification`, `Device`, `NotificationDelivery`.
- Auditoría: `AuditLog`.

## Migraciones y semillas

No se usa `synchronize`. El esquema se crea con migraciones TypeORM:

```bash
npm run db:migrate   # aplica migraciones
npm run db:show      # muestra el estado
npm run db:revert    # revierte la última
npm run db:seed      # datos ficticios de desarrollo
```

Las semillas crean roles, permisos, usuarios demo y datos de ejemplo ficticios. No incluyen datos personales reales.

Usuarios demo (`DemoPass123!`): `admin@playahonda.test`, `staff@playahonda.test`, `residente@playahonda.test`, `seguridad@playahonda.test`, `superadmin@playahonda.test`.

## Reglas

- No se crean entidades TypeORM para la base original.
- Los listados usan paginación (`page`, `limit`), filtros validados y ordenamiento desde listas cerradas.
- Las operaciones con varios pasos usan transacciones cuando corresponde.
