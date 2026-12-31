# Contrato de API (front ⇄ back)

Las formas JSON son los tipos de `frontend/src/models/types.ts`. Prefijo: `/api`. Dinero en Bs como número (2 decimales).
Errores: `{ "message": "texto en español para mostrar al usuario" }` con status 4xx/5xx.
Salvo login, `public` y `webhook`, las rutas exigen `Authorization: Bearer <token>`.

| Método | Ruta | Cuerpo | Respuesta | Equivale a (front) |
|---|---|---|---|---|
| POST | `/api/auth/login` | `{identity, password}` | `Session {workshop, owner}` + token | `auth.login` |
| POST | `/api/auth/logout` | – | 204 | `auth.logout` |
| GET | `/api/business` | – | `Business` | `business.get` |
| PUT | `/api/business` | `Business` + `products` | `Business` (agrega o actualiza productos por nombre y unidad) | `business.save` |
| POST | `/api/business/draft` | `{text, files: [{mimeType, data}]}` | `SetupDraft` (no guarda; `price: null` si falta) | `business.draft` |
| GET | `/api/orders` | – | `Order[]` | `orders.list` |
| GET | `/api/orders/:id` | – | `Order` | `orders.get` |
| POST | `/api/orders` | `{customer, text}` | `Order` | `orders.create` |
| GET | `/api/media/:id` | – | Archivo del mensaje | `orders.media` |
| POST | `/api/orders/:id/propose` | – | `Quote` (borrador; se rehace si hay mensajes nuevos y el dueño no lo editó) | `quotes.propose` |
| GET | `/api/quotes` | `?limit=` | `QuoteSummary[]` | `quotes.recent / all` |
| GET | `/api/quotes/stats` | – | `DashboardStats` | `quotes.stats` |
| GET | `/api/quotes/:number` | – | `Quote` | `quotes.get` |
| GET | `/api/quotes/:number/pdf` | – | PDF | – |
| PUT | `/api/quotes/:number/lines` | `QuoteLine[]` | `Quote` | `quotes.saveLines` |
| POST | `/api/quotes/:number/send` | – | `Quote` (envía el PDF si el pedido llegó por WhatsApp; status `esperando`; guarda en catálogo las líneas con `saveToCatalog`) | `quotes.send` |
| GET | `/api/public/quotes/:token` | – | `Quote` sin datos internos (sin auth) | `quotes.getByToken` |
| POST | `/api/public/quotes/:token/respond` | `{answer: "aceptada"\|"rechazada"}` | `Quote` | `quotes.respond` |
| GET | `/api/catalog` | – | `Product[]` | `catalog.list` |
| POST | `/api/catalog` | `Omit<Product,'id'>` | `Product` | `catalog.add` |
| PATCH | `/api/catalog/:id` | `{price}` | `Product` | `catalog.updatePrice` |
| DELETE | `/api/catalog/:id` | – | 204 | `catalog.remove` |
| GET | `/api/webhook/whatsapp` | – | `hub.challenge` | – |
| POST | `/api/webhook/whatsapp` | Aviso de Meta firmado | 200 | – |

## Reglas de negocio que debe respetar el back
- **Los precios salen del catálogo, nunca de la IA.** La IA solo elige `productId` y `qty`; el back pone `unitPrice` desde el catálogo (la única excepción es una línea `manualPrice` que pone el dueño). Una línea `manualPrice` sin precio impide enviar.
- Subtotal = `qty × unitPrice`; total = suma; anticipo = `total × depositPercent / 100` (50% por defecto).
- Estados de cotización: `borrador → esperando → aceptada | rechazada`. Solo se responde desde `esperando`.
- `shareToken` único e impredecible; la ruta pública no exige sesión y no expone datos del taller más allá de la cotización.
- La IA lee textos, fotos y audios en `backend/src/services/`. Si falla, la cotización queda vacía con un `message` claro, sin partidas inventadas.
- El webhook solo acepta avisos con la firma `X-Hub-Signature-256` válida y procesa cada mensaje una vez.
