# API de Cotiza Ya

API MVC de un taller con Express y SQLite. Implementa las 15 rutas del [contrato](../docs/api-contract.md). Requiere Node 22.16 o superior y el repositorio completo para compartir las reglas de redondeo con el frontend.

## Iniciar desde PowerShell

```powershell
cd backend
npm ci
$clave = Read-Host 'Contraseña del taller' -AsSecureString
$env:WORKSHOP_PASSWORD = [System.Net.NetworkCredential]::new('', $clave).Password
npm start
```

También puedes definir `WORKSHOP_PASSWORD` en un archivo local `backend/.env`. El servidor lee ese archivo al iniciar. El usuario inicial es `mario@carpinteria.bo`. Puedes configurar `WORKSHOP_IDENTITY`, `WORKSHOP_OWNER` y `WORKSHOP_NAME`.

La API escucha en el puerto 3000. En el primer arranque crea `data/cotizaya.sqlite` con dos pedidos de ejemplo y el catálogo inicial. Las siguientes ejecuciones conservan los cambios. Puedes configurar el puerto con `PORT`, el archivo con `DATABASE_PATH` y el plazo del taller con `DELIVERY_DAYS` (6 días por defecto).

## Integración con el frontend

El login devuelve `{workshop, owner, token}`. Envía `Authorization: Bearer <token>` en las rutas privadas. La sesión dura 24 horas y el logout la revoca. El proxy de Vite permite usar rutas relativas bajo `/api`.

La propuesta es idempotente por pedido. Guarda las partidas revisadas con `PUT /api/quotes/:number/lines`. Para productos del catálogo, la API recupera nombre, unidad y precio al guardar. Para una partida propia del maestro, usa `productId: null` y `manualPrice: true`. El precio queda fijado en la cotización.

La operación `send` publica el enlace, guarda las partidas manuales seleccionadas y cambia el estado a `esperando` en una transacción. Comparte la URL del frontend `/c/<shareToken>` con el cliente. La entrega del mensaje de WhatsApp y del PDF requiere un canal de envío externo. El tablero cuenta las cotizaciones a partir de su publicación.

## Análisis de pedidos

Configura `AWS_REGION`, `BEDROCK_MODEL_ID` y credenciales AWS con acceso al modelo. El servicio usa Bedrock Converse para elegir productos y cantidades. Los ejemplos ya incluyen texto del audio y notas del dibujo. El analizador también admite mensajes internos con `audioUri` de S3 para Amazon Transcribe, o `imageBase64` e `imageFormat` para imágenes. No hay un endpoint de importación en el contrato.

Si falla el análisis o falta el modelo, la propuesta devuelve un borrador vacío con un campo adicional `message` para mostrar al maestro. El taller puede seguir agregando partidas del catálogo.

## Pruebas

Desde `backend/`, ejecuta `npm test`. Las pruebas levantan la API en un puerto temporal, usan un analizador de prueba y comprueban el ciclo de cotización, los permisos, el catálogo y la persistencia.
