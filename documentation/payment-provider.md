# Pagos externos

El proyecto admite actualmente pagos manuales:

- Usuario registra referencia, monto, fecha y comprobante.
- Administración verifica o rechaza.
- Estado `PENDING`, `VERIFIED` o `REJECTED`.
- Proveedor `MANUAL`.

## Integración externa futura

Para Niubiz, Culqi, Yape u otro proveedor se necesita:

1. Cuenta comercial aprobada.
2. Credenciales de producción.
3. Webhook firmado.
4. Idempotencia.
5. Reconciliación con recibos.
6. Política de devoluciones.
7. Protección contra fraude.

El campo `provider` admite `EXTERNAL`, pero no debe activarse hasta que exista
una implementación real.

## Flujo recomendado

```text
Usuario -> crear intención -> proveedor -> webhook -> verificar firma
-> actualizar payment -> notificar usuario -> conciliar recibo
```

No guardar claves secretas en el frontend.

## Seguridad

- Verificar firma del webhook.
- Usar secreto distinto por entorno.
- Rechazar eventos repetidos.
- Registrar request ID.
- No confiar en el redirect del navegador.
- Confirmar el pago únicamente mediante webhook.
- Mantener auditoría de cambios.
