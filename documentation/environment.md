# Variables de entorno

No guarde `.env` reales ni secretos en Git.

## Backend

Configure estas variables en el servidor de producción.

### Servidor

| Variable | Ejemplo | Uso |
|---|---|---|
| `NODE_ENV` | `production` | Activa configuraciones de producción |
| `HOST` | `0.0.0.0` | Interfaz donde escucha NestJS |
| `PORT` | `3000` | Puerto HTTP |
| `CORS_ORIGINS` | `https://app.example.com` | Orígenes separados por coma |
| `SWAGGER_ENABLED` | `false` | Deshabilitar Swagger fuera de pruebas |
| `TRUST_PROXY_HOPS` | `1` | Hops detrás de proxy o balanceador |
| `THROTTLE_TTL_MS` | `60000` | Ventana de límite de solicitudes |
| `THROTTLE_LIMIT` | `100` | Solicitudes máximas por ventana |

### Base propia

| Variable | Uso |
|---|---|
| `DB_APP_HOST` | Host de MySQL |
| `DB_APP_PORT` | Puerto MySQL |
| `DB_APP_USER` | Usuario de aplicación |
| `DB_APP_PASSWORD` | Contraseña |
| `DB_APP_NAME` | `playa_honda_app` |

### Base original

| Variable | Uso |
|---|---|
| `DB_ORIGINAL_HOST` | Host accesible desde el backend |
| `DB_ORIGINAL_PORT` | Puerto MySQL |
| `DB_ORIGINAL_USER` | Usuario exclusivo de solo lectura |
| `DB_ORIGINAL_PASSWORD` | Contraseña |
| `DB_ORIGINAL_NAME` | `wevjwbte_playahon_data` |

El usuario original debe tener únicamente `SELECT` sobre las tablas necesarias.

### Conexiones

| Variable | Valor recomendado |
|---|---|
| `DB_CONNECTION_LIMIT` | `10` |
| `DB_RETRY_ATTEMPTS` | `3` |
| `DB_RETRY_DELAY_MS` | `1000` |

### Autenticación

| Variable | Uso |
|---|---|
| `JWT_ACCESS_SECRET` | Secreto aleatorio de al menos 32 caracteres |
| `JWT_ACCESS_TTL_SECONDS` | Duración del access token |
| `JWT_REFRESH_DAYS` | Duración del refresh token |
| `JWT_ISSUER` | Emisor esperado |
| `JWT_AUDIENCE` | Audiencia esperada |

Genere valores con:

```powershell
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

### Archivos

| Variable | Uso |
|---|---|
| `UPLOAD_DIR` | Directorio persistente, por ejemplo `/var/lib/playa-honda/uploads` |
| `UPLOAD_MAX_SIZE_BYTES` | Máximo configurable, entre 1024 y 26214400 |

### Firebase

Mantenga `FIREBASE_ENABLED=false` hasta tener credenciales reales.

Si se activa, configure `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL` y
`FIREBASE_PRIVATE_KEY`. Esta última puede contener saltos de línea; configure
la clave en el gestor de secretos del proveedor.

## Frontend web

| Variable | Uso |
|---|---|
| `VITE_API_BASE_URL` | URL base, por ejemplo `https://api.example.com/api/v1` |
| `VITE_API_PROXY_TARGET` | Solo desarrollo; destino del proxy Vite |

## Frontend móvil

| Variable | Uso |
|---|---|
| `VITE_API_MODE` | `http` en producción y `mock` solo para pruebas |
| `VITE_API_BASE_URL` | URL pública completa de la API |
| `VITE_API_PROXY_TARGET` | Solo desarrollo |

Para Android físico, no use `localhost`. Debe usar una URL HTTPS pública o el
IP de la red que permite el acceso.
