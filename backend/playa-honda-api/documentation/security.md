# Seguridad

- **Helmet** activo y CORS limitado a `CORS_ORIGINS`.
- **Límite de peticiones** con `@nestjs/throttler` (`THROTTLE_TTL_MS`, `THROTTLE_LIMIT`).
- **Validación estricta** con `ValidationPipe`: whitelist, rechazo de campos desconocidos y validación de tipos en todos los DTO.
- **Contraseñas** con Argon2. No se exponen hashes, tokens ni `storagePath` en respuestas.
- **JWT** de acceso corto y refresco con rotación, guardado hasheado. Reutilizar un refresco revocado bloquea la sesión y queda auditado.
- **Autorización por permisos** en cada endpoint sensible, además de restringir los datos al usuario y a sus propiedades verificadas.
- **Base original en solo lectura**: conexión con permisos de lectura y SQL controlado con parámetros; no se aceptan identificadores arbitrarios.
- **Archivos**: MIME permitido por lista cerrada, tamaño máximo configurable, nombre aleatorio generado por el servidor y extensión derivada del MIME, almacenamiento fuera de carpetas públicas (`storage/` ignorado por git). Las descargas exigen ser dueño o tener permiso de gestión.
- **Notificaciones**: los tokens FCM no se devuelven en las respuestas ni se guardan en la auditoría. Firebase es opcional; sin credenciales no se envían push.
- **Auditoría**: registra usuario, acción, módulo, entidad, descripción y contexto. Evita contraseñas, tokens y datos sensibles.
- **Errores**: el filtro global no expone trazas internas ni detalles de la base de datos.
- **Secretos**: solo por variables de entorno. No hay credenciales reales en el repositorio.
