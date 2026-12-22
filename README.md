# Cotiza Ya

**Del pedido por WhatsApp a la cotización aceptada.**

Un maestro carpintero recibe un pedido por WhatsApp (texto, dibujo y audio). Cotiza Ya lee el chat,
la IA propone las partidas usando **los precios del catálogo del maestro**, él las revisa, envía el PDF
y el cliente acepta desde un enlace.

> Diseño de referencia: <https://claude.ai/artifact/AM5srhRw2dPaW7Grjs1YR9>

## Estado

| Parte | Tecnología | Arquitectura | Estado |
|---|---|---|---|
| [`frontend/`](frontend) | React 18 · TypeScript · Vite | **MVVM** |
| [`backend/`](backend) | Node (por definir) | **MVC** | 
| [`docs/`](docs) | Contrato de API | – |

## Flujo del producto

1. **Pedidos:** llega el chat del cliente.
2. **La IA lee el pedido:** transcribe el audio, lee el dibujo y entiende qué se quiere.
3. **Partidas:** el maestro revisa y edita cantidades y precios. La IA solo elige productos y cantidades; **cada precio sale del catálogo**.
4. **PDF y envío:** vista previa y envío por WhatsApp con un enlace público.
5. **Cliente:** abre el enlace y acepta, pide un cambio o rechaza.
6. **Tablero:** dinero cerrado, tasa de cierre y tiempos.

## Empezar

Requisitos: Node 20 o superior.

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
```

Entra con cualquier correo y contraseña (el login es simulado).
Recorrido sugerido: **Pedidos → Cotizar → Proponer partidas con IA → Ver PDF y enviar → Enviar por WhatsApp → Ver cómo lo ve el cliente → Aceptar**.

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Revisa tipos y genera `dist/` |
| `npm run typecheck` | Solo revisa tipos |
| `npm run preview` | Sirve el build local |

## Estructura

```
cotizaYa/
├─ frontend/
│  └─ src/
│     ├─ models/       Tipos y reglas puras (totales, anticipo)        → Model
│     ├─ services/     Interfaces de datos + mock (luego http)         → Model (acceso a datos)
│     ├─ viewmodels/   Hooks useXxxViewModel: estado y comandos        → ViewModel
│     ├─ views/        Pantallas TSX sin lógica de negocio             → View
│     ├─ components/   Piezas de UI reutilizables
│     ├─ router/       Rutas y protección de sesión
│     └─ styles/       CSS global, shell y vistas
├─ backend/
│  └─ src/             models · controllers · routes · services · views
└─ docs/
   └─ api-contract.md  Endpoints, formas JSON y reglas de negocio
```

### Reglas de arquitectura del front

- Una **View** solo habla con su **ViewModel**; nunca con `services` directamente.
- Un **ViewModel** solo usa `services` y `models`; no sabe de HTML.
- Los **services** se usan a través de interfaces (`services/repositories.ts`). Hoy responde `services/mock`; mañana, `services/http`.
- Los cálculos de dinero viven en `models/types.ts`, en un solo lugar.

## Conectar el backend

1. El backend implementa [`docs/api-contract.md`](docs/api-contract.md) en el puerto `3000`.
2. Crear `frontend/src/services/http/index.ts` que cumpla la interfaz `Services` usando `fetch('/api/...')`.
3. Cambiar la exportación en `frontend/src/services/index.ts`.

Vite ya reenvía `/api` a `http://localhost:3000`. Las vistas y los ViewModels no cambian.

## Reglas de negocio clave

- **La IA no inventa precios.** Solo elige `productId` y cantidad; el precio sale del catálogo. Una línea con precio manual debe marcarse como tal.
- Subtotal = cantidad × precio unitario. Anticipo = total × 50 %.
- Estados de una cotización: `borrador → esperando → aceptada | rechazada`.
- El enlace público del cliente no requiere sesión.

## Notas y límites actuales

- Los datos son de ejemplo y los precios **no son reales de mercado**.
- La IA, el envío por WhatsApp y el PDF real (hoy `window.print()`) dependen del backend.
- Fechas y horas del mock (diciembre de 2026, 17:45) están escritas a mano.
- La sesión simulada se guarda en `localStorage`.

## Trabajo en equipo

- **Front:** Claude Code. **Back:** Codex, dentro de `backend/`, sin tocar `frontend/`.
- Si cambia un tipo en `frontend/src/models/types.ts`, actualizar también `docs/api-contract.md`.
