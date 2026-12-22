# Backend (MVC) — a cargo de Codex

Estado: **solo estructura**. Nada implementado todavía.

Contrato a cumplir: [`../docs/api-contract.md`](../docs/api-contract.md).
Tipos de referencia: [`../frontend/src/models/types.ts`](../frontend/src/models/types.ts).

## Estructura MVC propuesta

```
backend/src/
  models/        entidades + acceso a datos (Order, Quote, QuoteLine, Product, Workshop)
  controllers/   un controlador por recurso; validan entrada y arman la respuesta
  routes/        mapa ruta → controlador (prefijo /api)
  services/      lógica que no es de un solo modelo: IA (Transcribe/Bedrock), PDF, WhatsApp, cálculo de partidas
  views/         "V" de MVC en una API = serializadores/DTO JSON y plantilla del PDF
```

Stack sugerido (libre para Codex): Node 22 + TypeScript + Express, puerto `3000`
(el front ya hace proxy de `/api` a `http://localhost:3000`).

## Pendiente
Todo lo de la tabla de `docs/api-contract.md`. Prioridad: auth → catálogo → pedidos → `propose` → `send`/público.
