# Base de datos original de la intranet (solo lectura)

Fuente analizada: volcado `wevjwbte_playahon_data.sql` (MySQL 5.7, base `wevjwbte_playahon_data`).
La API se conecta con la conexión `originalConnection` (`DB_ORIGINAL_*`).

## Reglas de acceso

- Solo consultas `SELECT` parametrizadas mediante `OriginalDatabaseService.queryReadOnly`.
- Sin entidades TypeORM, sin migraciones, sin `synchronize` y sin escrituras.
- `read-only-sql.ts` rechaza varias sentencias, comentarios ejecutables y palabras de escritura.
- Nunca se seleccionan `Propietarios.usuario`, `Propietarios.clave`, `adm_usuarios.Pwd` ni `UsuariosOLD.clave`.
- Fechas como texto (`dateStrings: true`). Los `DECIMAL` llegan como texto y se convierten a número en la capa de integración.
- Nombres de tabla con mayúsculas/minúsculas según el volcado. En Linux MySQL puede distinguir mayúsculas; localmente MariaDB en Windows no.

## Tablas del volcado

| Tabla | Uso en la API |
| --- | --- |
| `Propietarios` | Propietario, documento, contacto y estado. |
| `Propiedades` | Código de propiedad, manzana, lote, departamento, partida y cuotas base. |
| `Cuotas` | Recibos de mantenimiento (oculto = 'si' se excluye). |
| `Servicios` | Lecturas y consumos de agua y electricidad. |
| `Boletines`, `Comunicados` | Metadatos de publicaciones de la intranet. |
| `Cuotas_Pagos`, `Estados` | Pagos y estados históricos. No usados todavía; no se modifican. |
| `Recibos`, `old_Cuota_Extraordinaria`, `Recibo_Servicios_old`, `old_Cuotas` | Formatos históricos. No usados. |
| `Servicios2`, `ServiciosDiario` | Copias/registros diarios. No usados; la fuente es `Servicios`. |
| `Galeria` | Metadatos de imágenes; no se usa todavía. |
| `visitantes` | Registro heredado de invitados. Los invitados nuevos viven en `playa_honda_app`. |
| `PropiedadesVentaAlquiler*` | Portal de venta/alquiler ajeno a la app. No usado. |
| `adm_usuarios`, `UsuariosOLD`, `Log_*`, `Rondas*`, `Bancos` | Usuarios heredados, bitácoras, rondas y banca. No usados. |

## Observaciones de datos

- `Propiedades.codigo` es único (254 códigos, 216 propietarios). `Propietarios` no tiene columna `codigo`.
- Un propietario puede tener varias propiedades. `Propiedades.id_propietario` siempre existe en `Propietarios`.
- `Propietarios.estado`: `activo`, `inactivo`, `eliminado` o vacío. Solo `activo` permite verificación de titularidad.
- `Propietarios.documento` puede estar vacío; se conserva como texto para no perder ceros a la izquierda.
- `Cuotas.estado`: `cancelado` o `pendiente`. `Cuotas.moneda`: `soles` o `dolares`.
- `Cuotas.tipo`: `ordinaria`, `extraordinaria`, `alquiler` u `otros`. `Cuotas.oculto`: `si`, `no` o nulo.
- `Cuotas.observacion` es texto libre; el vencimiento no está en la tabla y se calcula en el módulo de recibos.
- `Servicios.fecha` es la fecha de la lectura. Las columnas de lectura/consumo pueden ser nulas.
- `Boletines` y `Comunicados` solo guardan `nombre` y `fe_creacion`; no hay ruta de archivo.

## Servicios de integración

Ubicación: `src/integrations/original-database/`.

- `OriginalPropertiesQueryService`: `listProperties`, `findPropertyByCode`, `listPropertiesByOwnerId`, `listPropertiesByDocument`, `findOwnerById`, `findOwnerByDocument`, `findActiveOwnership`.
- `OriginalReceiptsQueryService`: `listReceiptsByPropertyCodes`, `findReceiptById`.
- `OriginalServicesQueryService`: `listServiceReadingsByPropertyCodes`, `findServiceReadingById`.
- `OriginalNewsQueryService`: `listBulletins`, `findBulletinById`, `listAnnouncements`, `findAnnouncementById`.

Todas las listas se paginan con `limit` (1 a 100, por defecto 50) y `offset`. Los códigos de propiedad y los filtros siempre viajan como parámetros. Las búsquedas de texto escapan `!`, `%` y `_` con `ESCAPE '!'`.

La verificación de titularidad del registro usa `findActiveOwnership(documento, codigo|partida)`.
