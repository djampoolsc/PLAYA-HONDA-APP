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

### Residentes (propietarios)

`npm run db:seed:residents` registra en `playa_honda_app` a todos los propietarios de la base original que tienen al menos una propiedad (lectura de `Propietarios` y `Propiedades`; nunca lee `clave`). Es idempotente.

- Crea un usuario `RESIDENT` activo por propietario con contraseña `DemoPass123!`.
- Correo: el `email` del propietario; si no existe, su `usuario` si es un correo válido; si no, `<usuario>@playahonda.test` o `propietario<id_propietario>@playahonda.test`.
- DNI: `documento` si no está vacío ni repetido en otro usuario.
- Crea un vínculo `VERIFIED` (`ADMIN_REVIEW`) con cada propiedad del propietario.
- El acceso también funciona con el DNI como identificador. Requiere TLS si el host es TiDB Cloud.

## Reglas

- No se crean entidades TypeORM para la base original.
- Los listados usan paginación (`page`, `limit`), filtros validados y ordenamiento desde listas cerradas.
- Las operaciones con varios pasos usan transacciones cuando corresponde.
