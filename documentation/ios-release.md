# Publicación iOS

La plataforma iOS fue creada parcialmente en este entorno Windows.

La compilación y publicación requieren macOS con Xcode.

## Requisitos externos

- Apple Developer Program.
- Certificados de distribución.
- Identificador de aplicación.
- Provisioning profile.
- App Store Connect.
- Capturas iPhone/iPad.
- Política de privacidad pública.
- Clasificación de contenido.
- Declaración de datos.

## Identificador recomendado

```text
com.playalahonda.app
```

El identificador debe coincidir con Android si se desea una identidad común,
pero Apple permite su propio bundle ID.

## Desde macOS

```bash
cd frontend/playa-honda-mobile
npm ci
npm run build
npx cap sync ios
open ios/App/App.xcworkspace
```

En Xcode:

1. Seleccionar el target App.
2. Configurar Signing & Capabilities.
3. Configurar Bundle Identifier.
4. Configurar Push Notifications.
5. Agregar GoogleService-Info.plist si Firebase se usa.
6. Archivar.
7. Subir a App Store Connect.

## Limitación actual

Windows no puede ejecutar Xcode ni firmar una aplicación iOS.

La carpeta `ios/` existe parcialmente, pero el `cap sync ios` falló al crear
symlinks por permisos de Windows. Completarla en macOS.
