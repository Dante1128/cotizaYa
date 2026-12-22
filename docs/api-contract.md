# Contrato de API (front ⇄ back)

El front ya funciona con datos simulados (`frontend/src/services/mock`). El backend debe exponer
estos endpoints con **las mismas formas JSON** que los tipos de `frontend/src/models/types.ts`
(fuente de verdad de los campos). Prefijo: `/api`. Dinero en Bs como número (2 decimales).
Errores: `{ "message": "texto en español para mostrar al usuario" }` con status 4xx/5xx.

| Método | Ruta | Cuerpo | Respuesta | Equivale a (front) |
|---|---|---|---|---|
| POST | `/api/auth/login` | `{identity, password}` | `Session {workshop, owner}` + token | `auth.login` |
| POST | `/api/auth/logout` | – | 204 | `auth.logout` |
| GET | `/api/orders` | – | `Order[]` | `orders.list` |
| GET | `/api/orders/:id` | – | `Order` | `orders.get` |
| POST | `/api/orders/:id/propose` | – | `Quote` (borrador; idempotente) | `quotes.propose` |
| GET | `/api/quotes` | `?limit=` | `QuoteSummary[]` | `quotes.recent / all` |
| GET | `/api/quotes/stats` | – | `DashboardStats` | `quotes.stats` |
| GET | `/api/quotes/:number` | – | `Quote` | `quotes.get` |
| PUT | `/api/quotes/:number/lines` | `QuoteLine[]` | `Quote` | `quotes.saveLines` |
| POST | `/api/quotes/:number/send` | – | `Quote` (status `esperando`; guarda en catálogo las líneas con `saveToCatalog`) | `quotes.send` |
| GET | `/api/public/quotes/:token` | – | `Quote` (sin auth) | `quotes.getByToken` |
| POST | `/api/public/quotes/:token/respond` | `{answer: "aceptada"\|"rechazada"}` | `Quote` | `quotes.respond` |
| GET | `/api/catalog` | – | `Product[]` | `catalog.list` |
| POST | `/api/catalog` | `Omit<Product,'id'>` | `Product` | `catalog.add` |
| PATCH | `/api/catalog/:id` | `{price}` | `Product` | `catalog.updatePrice` |

## Reglas de negocio que debe respetar el back
- **Los precios salen del catálogo, nunca de la IA.** La IA solo elige `productId` y `qty`; el back pone `unitPrice` desde el catálogo (la única excepción es una línea `manualPrice` que pone el maestro).
- Subtotal = `qty × unitPrice`; total = suma; anticipo = `total × depositPercent / 100` (50% por defecto).
- Estados de cotización: `borrador → esperando → aceptada | rechazada`. Solo se responde desde `esperando`.
- `shareToken` único e impredecible; la ruta pública no exige sesión y no expone datos del taller más allá de la cotización.
- Audio → transcripción (Amazon Transcribe) y foto/texto → comprensión (Amazon Bedrock) viven en `services/` del back. Si la IA falla, devolver la cotización vacía y un `message` claro, no inventar partidas.

## Cómo conectar el front
Crear `frontend/src/services/http/index.ts` que implemente la interfaz `Services`
(`frontend/src/services/repositories.ts`) con `fetch('/api/...')` y cambiar la exportación en
`frontend/src/services/index.ts`. Ninguna vista ni ViewModel necesita cambios.
