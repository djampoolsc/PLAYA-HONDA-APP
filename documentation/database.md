# Operación de bases de datos

## Bases separadas

### `playa_honda_app`

- Controlada por esta aplicación.
- Lectura y escritura.
- Gestionada mediante migraciones.
- Requiere respaldos regulares.
- Contiene datos de usuarios y operaciones.

### `wevjwbte_playahon_data`

- Base original de la intranet.
- Solo consulta mediante la API.
- No debe tener cambios de esquema realizados por este proyecto.
- No debe versionarse ni respaldarse dentro del repositorio.

## Migraciones

Ejecutar:

```powershell
Set-Location backend/playa-honda-api
npm run db:migrate
```

Ver estado:

```powershell
npm run db:show
```

Revertir una migración:

```powershell
npm run db:revert
```

No use revertir en producción sin un plan de recuperación.

## Semillas

```powershell
npm run db:seed
```

Las semillas son idempotentes y contienen datos ficticios. La contraseña
`DemoPass123!` está solo para demostración y debe cambiarse o eliminarse antes
de exponer el entorno.

## Desarrollo con Docker

Los recursos están en la carpeta `database/`.

```powershell
Set-Location database
Copy-Item .env.example .env
docker compose --env-file .env up -d
```

Conectar al contenedor:

```powershell
docker exec -it playa-honda-mysql mysql -uroot -p
```

## Respaldo

Local:

```powershell
Set-Location database
.\backup.ps1
```

Los respaldos se guardan en `database/backups/` y están fuera del propósito del
repositorio.

## Restauración

```powershell
Set-Location database
.\restore.ps1 -BackupFile .\backups\archivo.sql.gz
```

Verifique primero que la aplicación no esté escribiendo en la base. El script
pide confirmación explícita.

## Permisos recomendados

Usuario de `playa_honda_app`:

- `SELECT`
- `INSERT`
- `UPDATE`
- `DELETE`
- `CREATE`
- `ALTER`
- `INDEX`

La API no necesita acceso a otras bases ni privilegios de administración.

Usuario de la base original:

- `SELECT`
- Sin `INSERT`, `UPDATE`, `DELETE`, `DROP`, `ALTER` ni administración.
