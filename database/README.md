# Base de datos

Esta carpeta contiene recursos para crear y operar la base de datos propia
`playa_honda_app`.

La base original `wevjwbte_playahon_data` pertenece a la intranet. No se debe
copiar, modificar ni incluir en este repositorio.

## Contenido

- `docker-compose.yml`: MySQL 8.4 para desarrollo local.
- `.env.example`: variables locales del contenedor.
- `init/00-create-database.sql`: creación explícita de la base y permisos.
- `backup.ps1`: respaldo con `mysqldump` en Windows.
- `restore.ps1`: restauración controlada en Windows.

## Inicio local

```powershell
Set-Location database
Copy-Item .env.example .env
docker compose --env-file .env up -d
```

Cambie las contraseñas de `.env` antes de iniciar el contenedor.

El contenedor expone MySQL en `127.0.0.1:3306`. La API usa las variables
`DB_APP_*` descritas en `documentation/environment.md`.

## Migrar y sembrar

Desde `backend/playa-honda-api`:

```powershell
npm install
npm run db:migrate
npm run db:seed
```

Las migraciones deben ejecutarse después de configurar `.env` o las variables
del entorno. No use `synchronize: true`; el proyecto utiliza migraciones de
TypeORM.

Las semillas crean roles, permisos y usuarios ficticios de demostración. La
contraseña ficticia se define en el código del seed y no debe usarse en
producción.

## Respaldos

```powershell
Set-Location database
.\backup.ps1
```

El respaldo usa variables locales y guarda archivos comprimidos en `backups/`.
No agregue respaldos reales al control de versiones.

## Restauración

```powershell
Set-Location database
.\restore.ps1 -BackupFile .\backups\archivo.sql.gz
```

La restauración requiere confirmar explícitamente la operación y reemplaza los
datos existentes en la base de destino.
