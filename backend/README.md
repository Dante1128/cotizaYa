# API de Cotiza Ya

API MVC de un negocio con Express y SQLite. Requiere Node 22.12 o superior y el repositorio completo, porque comparte las reglas de totales con el frontend.

## Iniciar

```bash
npm ci
cp .env.example .env
npm start
```

`WORKSHOP_PASSWORD` es obligatoria. La API escucha en el puerto 3000 y guarda todo en `data/cotizaya.sqlite`, incluidos los archivos que envían los clientes. Respalda ese archivo. Si `frontend/dist` existe, el mismo puerto sirve también las pantallas.

También puedes configurar `PORT`, `DATABASE_PATH`, `DELIVERY_DAYS`, `WORKSHOP_NAME` y `TIMEZONE` (`America/La_Paz` por defecto).

## IA

| `AI_PROVIDER` | Configuración | Audios |
|---|---|---|
| `gemini` (por defecto) | `GEMINI_API_KEY`, `GEMINI_MODEL` | Sí |
| `bedrock` | Credenciales AWS, `AWS_REGION`, `BEDROCK_MODEL_ID` (Nova Lite) | No: el agente pide que lo escriban |

En el nivel gratis de Gemini, Google puede usar el contenido para mejorar sus productos. Con clientes reales usa el nivel de pago o Bedrock.

La IA nunca recibe ni define precios al cotizar. Elige productos y cantidades, y el servidor pone el precio. Lo que no está en el catálogo queda sin precio y bloquea el envío hasta que el dueño lo complete.

## Conectar WhatsApp

1. Completa en `.env` `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_TOKEN`, `WHATSAPP_APP_SECRET` y `WHATSAPP_VERIFY_TOKEN`.
2. Compila las pantallas con `npm --prefix ../frontend run build`.
3. Abre un túnel con `ngrok http 3000` y copia la dirección HTTPS en `PUBLIC_URL`.
4. Reinicia la API con `npm start`.
5. En Meta, abre WhatsApp > Configuración > Webhook. Usa `https://TU-DIRECCION/api/webhook/whatsapp` y la misma frase de `WHATSAPP_VERIFY_TOKEN`.
6. Suscribe el campo `messages`.
7. Escribe al número desde un celular registrado como destinatario de prueba.

El túnel publica también el inicio de sesión: usa una contraseña larga.

El agente espera 6 segundos después del último mensaje para responder a todo junto. Los mensajes libres y el PDF solo se pueden enviar dentro de las 24 horas desde el último mensaje del cliente.

## Pruebas

`npm test` levanta la API en un puerto temporal con IA y WhatsApp simulados.
