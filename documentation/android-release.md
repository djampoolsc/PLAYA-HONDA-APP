# Publicación Android

## Identificador

El paquete de producción es:

```text
com.playalahonda.app
```

No cambiarlo después de publicar la primera versión.

## Keystore

Crear una clave de publicación única y conservarla fuera del repositorio:

```powershell
keytool -genkeypair -v -keystore release.jks -alias playa-honda -keyalg RSA -keysize 4096 -validity 36500
```

Guardar:

- `release.jks`
- Contraseña del keystore.
- Alias.
- Contraseña de la clave.

Una pérdida del keystore impide actualizar la aplicación publicada.

## Firebase

Crear proyecto Firebase:

1. Registrar aplicación Android con `com.playalahonda.app`.
2. Descargar `google-services.json`.
3. Colocar el archivo en `android/app/google-services.json`.
4. Activar Cloud Messaging.

El archivo no debe subirse a Git.

## GitHub Actions

El workflow `release-android.yml` solicita ejecución manual.

Secrets requeridos:

- `GOOGLE_SERVICES_JSON_BASE64`
- `ANDROID_KEYSTORE_BASE64`
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`

Generar Base64:

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("release.jks"))
[Convert]::ToBase64String([IO.File]::ReadAllBytes("google-services.json"))
```

## Google Play

Antes de publicar:

- Cuenta Google Play Console.
- Política de privacidad pública.
- Capturas en teléfono.
- Icono 512 x 512.
- Gráfico de funciones 1024 x 500.
- Clasificación de contenido.
- Declaración de datos.
- Política de permisos.
- Prueba interna.
- Prueba cerrada con propietarios piloto.
- Producción.

## Versión

Cada publicación debe aumentar `versionCode`.

`versionName` debe ser legible, por ejemplo `1.0.0`.

## Archivos externos

No incluir en Git:

- `google-services.json`
- `release.jks`
- Contraseñas.
- Claves de Firebase.
