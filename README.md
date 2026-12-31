# Cotiza Ya

**Del pedido por WhatsApp a la cotización aceptada.**

Cotiza Ya sirve a cualquier negocio que cotiza: imprentas, banners, botargas, maquetas, construcción, páginas web, florerías y más. Un agente atiende a los clientes por WhatsApp, prepara la cotización con los precios del catálogo y, cuando el dueño la aprueba, envía el PDF.

[Diseño de referencia](https://claude.ai/artifact/AM5srhRw2dPaW7Grjs1YR9)

## Cómo funciona

1. El dueño cuenta qué vende con un texto, un audio, una foto o el PDF de su lista de precios. La IA arma el perfil y el catálogo, y el dueño los corrige.
2. El cliente escribe por WhatsApp. El agente pide los datos que faltan, sin dar precios.
3. La IA propone partidas y cantidades. El servidor pone los precios del catálogo y marca lo que no tiene precio.
4. El dueño revisa y envía. El cliente recibe el PDF y un enlace para aceptar o rechazar.

Cada instalación atiende a un negocio.

| Módulo | Tecnología |
|---|---|
| [Frontend](frontend/) | React 18, TypeScript y Vite · MVVM |
| [Backend](backend/) | Node.js, Express y SQLite · MVC |
| [Contrato de API](docs/api-contract.md) | JSON bajo `/api` |

## Ejecutar

Requiere Node.js 22.12 o superior.

```bash
cd backend
npm ci
cp .env.example .env   # completa WORKSHOP_PASSWORD y GEMINI_API_KEY
npm start
```

En otra terminal:

```bash
cd frontend
npm ci
npm run dev
```

Abre [localhost:5173](http://localhost:5173) y entra con `WORKSHOP_IDENTITY` y `WORKSHOP_PASSWORD`. Sin WhatsApp también puedes probar la IA con **Agregar pedido a mano**.

Para ver las pantallas con datos simulados, sin backend, usa `npm run demo` en `frontend/`.

La conexión con WhatsApp y las opciones de IA están en la [guía del backend](backend/README.md).

## Estructura

- `frontend/src/models/` contiene los tipos de dominio y las reglas de totales y anticipo.
- `frontend/src/services/` define la interfaz de acceso a datos y sus implementaciones: HTTP y simulada.
- `frontend/src/viewmodels/` contiene el estado y las acciones que usan las vistas de `frontend/src/views/`.
- `backend/src/` contiene los modelos, controladores, rutas, servicios y serializadores de la API.
- `backend/test/` contiene las pruebas de integración por HTTP.

## Verificar el proyecto

Después de instalar las dependencias de ambos módulos, ejecuta desde la raíz:

```bash
npm --prefix frontend run build
npm --prefix backend test
```
