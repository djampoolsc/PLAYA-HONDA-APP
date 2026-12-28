# Autenticación y autorización

## Tokens

- **Acceso**: JWT firmado con `JWT_ACCESS_SECRET`, duración `JWT_ACCESS_TTL_SECONDS`, emisor `JWT_ISSUER`, audiencia `JWT_AUDIENCE`. Incluye `sid` (sesión) y se valida contra la sesión activa.
- **Refresco**: se guarda hasheado y se rota en cada uso. `JWT_REFRESH_TTL_DAYS` define su duración. Reutilizar un refresco revocado se audita como `AUTH_REFRESH_REUSE_DETECTED`.
- Las contraseñas se guardan con Argon2.

## Endpoints

| Método | Ruta | Descripción |
| --- | --- | --- |
| POST | `/auth/register` | Registro de usuario (queda `PENDING`). |
| POST | `/auth/login` | Inicio de sesión; devuelve tokens y usuario. |
| POST | `/auth/refresh` | Rota el refresco y emite nuevos tokens. |
| POST | `/auth/logout` | Cierra la sesión y revoca el refresco. |
| GET | `/auth/profile` | Perfil del usuario autenticado. |
| POST | `/auth/forgot-password` | Solicita recuperación de contraseña. |
| POST | `/auth/reset-password` | Restablece la contraseña con el token recibido. |

## Roles y permisos

Roles: `SUPERADMIN`, `ADMIN`, `RESIDENT`, `SECURITY`, `STAFF`. Los permisos se guardan en base y se asignan a roles. `SUPERADMIN` tiene todos; `ADMIN` tiene todos salvo `roles.manage`.

Un guard global exige autenticación. `@RequirePermissions('...')` restringe cada endpoint. Ejemplos: `complaints.manage`, `incidents.manage`, `uploads.create`, `notifications.manage`, `audit.read`.

Las consultas se limitan al usuario y a sus propiedades verificadas. Un recurso ajeno se responde como 404 cuando corresponde no revelar su existencia.
