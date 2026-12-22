# Cotiza Ya

**Del pedido por WhatsApp a la cotización aceptada.**

Cotiza Ya ayuda a un taller de carpintería a revisar pedidos, preparar cotizaciones con los precios de su catálogo y registrar la respuesta del cliente desde un enlace público.

[Diseño de referencia](https://claude.ai/artifact/AM5srhRw2dPaW7Grjs1YR9)

## Estado del proyecto

| Módulo | Tecnología | Disponible |
|---|---|---|
| [Frontend](frontend/) | React 18, TypeScript y Vite · MVVM | Demostración completa con datos simulados, vista imprimible y tablero |
| [Backend](backend/) | Node.js, Express y SQLite · MVC | Las 15 rutas del contrato, con sesiones, persistencia y publicación de cotizaciones |
| [Contrato de API](docs/api-contract.md) | JSON bajo `/api` | Endpoints, estructuras de datos y reglas de negocio |

## Probar la demostración

Requiere Node.js 22.16 o superior para trabajar con ambos módulos.

```bash
cd frontend
npm ci
npm run dev
```

Abre [localhost:5173](http://localhost:5173) e inicia sesión con cualquier correo y contraseña. En **Pedidos**, elige un pedido y selecciona **Cotizar**. Revisa las partidas, abre la vista del PDF y simula el envío. Usa **Ver cómo lo ve el cliente** para abrir el enlace y responder. El **Tablero** muestra el monto aceptado, la tasa de cierre y el tiempo promedio.

Puedes guardar la vista imprimible como PDF desde el diálogo de impresión del navegador. Los pedidos y los precios de la demo son de ejemplo.

## Ejecutar la API

En PowerShell, desde la raíz del proyecto:

```powershell
cd backend
npm ci
$clave = Read-Host 'Contraseña del taller' -AsSecureString
$env:WORKSHOP_PASSWORD = [System.Net.NetworkCredential]::new('', $clave).Password
npm start
```

La API escucha en el puerto `3000`. El usuario inicial es `mario@carpinteria.bo`. El primer arranque carga dos pedidos y un catálogo de ejemplo en `backend/data/cotizaya.sqlite`.

La API admite propuestas con Amazon Bedrock y transcripción con Amazon Transcribe cuando se configuran las credenciales y el modelo. Si falla el análisis o falta la configuración, devuelve un borrador editable con un mensaje. Las partidas de catálogo toman el precio del taller y el anticipo predeterminado es del 50 %. Al publicar una cotización, su estado pasa de `borrador` a `esperando` y el cliente puede aceptarla o rechazarla sin iniciar sesión. Consulta la [configuración del backend](backend/README.md).

El frontend usa el servicio simulado. La integración con la API requiere un adaptador HTTP para la interfaz `Services`. Vite ya reenvía las peticiones a `/api` al puerto `3000`. El envío automático del PDF por WhatsApp requiere un canal de entrega externo.

## Estructura

- `frontend/src/models/` contiene los tipos de dominio y las reglas de totales y anticipo.
- `frontend/src/services/` define la interfaz de acceso a datos y su implementación simulada.
- `frontend/src/viewmodels/` contiene el estado y las acciones que usan las vistas de `frontend/src/views/`.
- `backend/src/` contiene los modelos, controladores, rutas, servicios y serializadores de la API.
- `backend/test/` contiene las pruebas de integración por HTTP.

## Verificar el proyecto

Después de instalar las dependencias de ambos módulos, ejecuta desde la raíz:

```bash
npm --prefix frontend run build
npm --prefix backend test
```
