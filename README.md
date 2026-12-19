# Núcleo

Panel de vida para estudiantes: organiza tu semana, estudia con método y cuida tu energía.
El plan del día se adapta a cómo estás (sueño, ánimo y estrés) con reglas deterministas; la IA es opcional y solo para el plan Pro.

**Stack**: Next.js 16 (App Router, Server Actions) · TypeScript · Tailwind CSS 4 · Supabase (Auth, Postgres, RLS) · next-intl ·
Three.js con @react-three/fiber y drei (solo en Inicio) · Stripe (suscripciones) · API de Anthropic (solo servidor) · Vitest · Playwright.

---

## Índice

1. [Puesta en marcha local](#1-puesta-en-marcha-local)
2. [Supabase](#2-supabase)
3. [Stripe (modo test)](#3-stripe-modo-test)
4. [Anthropic (IA)](#4-anthropic-ia)
5. [Correo al tutor (Resend)](#5-correo-al-tutor-resend)
6. [Tests](#6-tests)
7. [Despliegue en Vercel](#7-despliegue-en-vercel)
8. [Antes de publicar](#8-antes-de-publicar-lista-de-comprobación)
9. [Estructura y decisiones](#9-estructura-y-decisiones)

---

## 1. Puesta en marcha local

Requisitos: **Node 22+**, **pnpm 10+** y **Docker** en marcha.

```bash
pnpm install
```

```bash
cp .env.example .env.local
```

```bash
pnpm db:start
```

`pnpm db:start` arranca Supabase local (Postgres, Auth y Mailpit), aplica las migraciones e imprime las claves.
Copia `Publishable key` y `Secret key` en `.env.local` (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` y `SUPABASE_SECRET_KEY`).

```bash
pnpm seed
```

```bash
pnpm dev
```

Abre http://localhost:3000 y entra con una de las cuentas de ejemplo (contraseña `nucleo1234`):

| Cuenta | Plan | Para probar |
|---|---|---|
| `demo@nucleo.test` | Gratis | Todo lo gratuito; los avisos de "función Pro" |
| `pro@nucleo.test` | Pro (suscripción ficticia, sin Stripe) | IA (con `AI_MOCK=1` o una clave real), flashcards ilimitadas, estadísticas avanzadas |

Útil en local:

- **Correos de Auth** (recuperar contraseña, confirmar email): Mailpit en http://127.0.0.1:54324.
- **Correo al tutor** (menores de 14): sin `RESEND_API_KEY`, el enlace se imprime en la consola de `pnpm dev`.
- **IA sin clave**: pon `AI_MOCK=1` en `.env.local` y las funciones de IA devuelven ejemplos marcados como "[Ejemplo sin IA]".
- **Pagos sin Stripe**: sin `STRIPE_SECRET_KEY`, la página de suscripción indica que los pagos no están configurados; el resto funciona.

> Si `supabase start` no consigue descargar las imágenes de Docker, prueba con `SUPABASE_INTERNAL_IMAGE_REGISTRY=docker.io pnpm db:start`.

### Scripts

| Comando | Qué hace |
|---|---|
| `pnpm dev` | Servidor de desarrollo (http://localhost:3000) |
| `pnpm build` / `pnpm start` | Compilación y servidor de producción |
| `pnpm typecheck` | Genera los tipos de rutas y comprueba TypeScript |
| `pnpm lint` | ESLint |
| `pnpm test` | Tests unitarios (Vitest) |
| `pnpm test:integration` | Tests de RLS contra el Supabase local |
| `pnpm test:e2e` | Pruebas de humo E2E (Playwright) |
| `pnpm db:start` / `pnpm db:stop` | Arranca o para Supabase local |
| `pnpm db:reset` | Recrea la base local con todas las migraciones (borra los datos) |
| `pnpm seed` | Crea las cuentas de ejemplo con datos relativos a hoy (solo contra Supabase local) |

---

## 2. Supabase

### Local

Todo lo configura `supabase/config.jsonc`. Las migraciones están en `supabase/migrations/` y se aplican con `pnpm db:start` o `pnpm db:reset`.

**Google OAuth en local** (opcional): crea un cliente OAuth "Aplicación web" en Google Cloud Console con la URI de redirección
`http://127.0.0.1:54321/auth/v1/callback`, rellena `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` y `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET`
en `.env.local` y reinicia Supabase. Sin credenciales, deja valores de relleno (`dummy`): el botón de Google fallará, pero el resto funciona.

### En la nube

1. Crea un proyecto en https://supabase.com (región UE recomendada, p. ej. Frankfurt, por el RGPD).
2. Aplica las migraciones:

   ```bash
   pnpm dlx supabase login
   ```

   ```bash
   pnpm dlx supabase link --project-ref TU_PROJECT_REF
   ```

   ```bash
   pnpm dlx supabase db push
   ```

3. **Project Settings → API Keys**: copia la URL, la *publishable key* y la *secret key* a las variables de entorno.
4. **Authentication → URL Configuration**:
   - *Site URL*: `https://tu-dominio.es`
   - *Redirect URLs*: `https://tu-dominio.es/**` (y `http://localhost:3000/**` si quieres probar contra la nube desde local).
5. **Authentication → Providers → Google**: activa el proveedor con tu Client ID y Secret. En Google Cloud, la URI de redirección es
   `https://TU_PROJECT_REF.supabase.co/auth/v1/callback`.
6. **Authentication → Emails**: configura un SMTP propio para los correos de Auth (el de Supabase tiene límites muy bajos).
7. No ejecutes `pnpm seed` contra producción (el script se niega salvo que pongas `SEED_ALLOW_REMOTE=1`).

**Seguridad de datos**: todas las tablas tienen RLS (`user_id = auth.uid()`), las claves ajenas son compuestas `(id, user_id)` para que nadie pueda
enlazar sus filas con objetos de otro usuario, `subscriptions` solo se escribe con la clave secreta (webhook) y `parental_consents` no es accesible
desde el cliente. `pnpm test:integration` lo comprueba con dos usuarios reales.

---

## 3. Stripe (modo test)

1. En el [Dashboard de Stripe](https://dashboard.stripe.com/test) (modo test), crea el producto **Núcleo Pro** con dos precios recurrentes:
   3 €/mes y 25 €/año (o los importes que quieras).
2. Copia los IDs de precio (`price_…`) en `STRIPE_PRICE_MONTHLY` y `STRIPE_PRICE_YEARLY`, y la clave secreta (`sk_test_…`) en `STRIPE_SECRET_KEY`.
   Ajusta `PRO_PRICE_MONTHLY_EUR` y `PRO_PRICE_YEARLY_EUR`: son los importes que **muestra** la app (el cobro real lo define el precio de Stripe).
3. **Portal de cliente**: en *Settings → Billing → Customer portal* actívalo y permite cancelar y cambiar de plan entre los dos precios.
4. **Webhook en local** con la [CLI de Stripe](https://docs.stripe.com/stripe-cli):

   ```bash
   stripe login
   ```

   ```bash
   stripe listen --forward-to localhost:3000/api/stripe/webhook --events checkout.session.completed,customer.subscription.created,customer.subscription.updated,customer.subscription.deleted
   ```

   Copia el `whsec_…` que imprime en `STRIPE_WEBHOOK_SECRET` y reinicia `pnpm dev`.
5. **Prueba**: entra como `demo@nucleo.test` → Perfil → Suscripción → *Mensual*. Paga con la tarjeta `4242 4242 4242 4242`, cualquier fecha futura y cualquier CVC.
   Al volver, en unos segundos el plan pasa a **Pro**. "Gestionar suscripción" abre el portal; si cancelas, sigues siendo Pro hasta el final del periodo.
   Para probar un pago rechazado usa `4000 0000 0000 0002`.
6. **Producción**: *Developers → Webhooks → Add endpoint* `https://tu-dominio.es/api/stripe/webhook` con los cuatro eventos anteriores,
   y usa el *signing secret* de ese endpoint.

Cómo funciona: `/api/stripe/checkout` crea (o reutiliza) el cliente de Stripe y una sesión de Checkout con tu id interno;
el webhook verifica la firma, **recupera la suscripción actual** (no se fía del orden de los eventos) y la guarda con la clave secreta.
Al borrar la cuenta se borra también el cliente en Stripe, lo que cancela la suscripción.

---

## 4. Anthropic (IA)

- `ANTHROPIC_API_KEY`: créala en https://console.anthropic.com. Solo se lee en el servidor (`src/lib/ai/client.ts` importa `server-only`).
- Modelos configurables: `AI_MODEL_FAST` (tareas simples: captura, reflexión, flashcards y preguntas) y `AI_MODEL_SMART`
  (plan de estudio y resúmenes de apuntes largos).
- Límites por usuario: `AI_DAILY_LIMIT` (al día) y `AI_PER_MINUTE`. Se aplican de forma atómica en la base de datos.
- `AI_MOCK=1` devuelve respuestas de ejemplo sin llamar a la API (desarrollo y tests). **No lo actives en producción.**

Cada ruta (`/api/ai/*`) comprueba, en este orden: sesión → cuenta activa → plan Pro → consentimiento de IA → tamaño y validación (zod)
→ cuota → llamada → validación de la salida. Los errores devuelven códigos claros (401, 402, 403, 413, 400, 429, 503) con mensajes traducidos.
La reflexión del check-in detecta antes señales de crisis de forma local; si las hay, muestra los recursos de ayuda **y no llama a la IA**.
Nada de lo que se envía o se recibe se escribe en los logs.

---

## 5. Correo al tutor (Resend)

Para menores de 14 años, la cuenta queda pendiente hasta que un tutor confirme con un enlace. En producción:

1. Crea una cuenta en https://resend.com, verifica tu dominio y crea una API key.
2. Rellena `RESEND_API_KEY` y `EMAIL_FROM` (p. ej. `Núcleo <hola@tu-dominio.es>`).

Sin `RESEND_API_KEY`, el enlace solo se imprime en la consola del servidor (útil en local).

---

## 6. Tests

```bash
pnpm test
```

Tests unitarios de la lógica pura: SM-2, calculadora de nota necesaria, reglas de "Tu día", plan de examen, sobrecarga, repetición de tareas,
captura rápida, rachas, detección de crisis, edad, estadísticas, cliente de IA (SDK simulado) y webhook de Stripe (firma y sincronización).

```bash
pnpm test:integration
```

RLS con dos usuarios en el Supabase local: B no puede leer, modificar, borrar ni crear filas a nombre de A en ninguna tabla,
ni colgar sus filas de objetos de A, ni escribir su suscripción o su cuota de IA. Se omite si Supabase local no está en marcha.

```bash
pnpm test:e2e
```

Humo E2E con Playwright (escritorio y móvil): páginas públicas y cabeceras de seguridad, redirección sin sesión, recorrido por las cinco áreas,
captura rápida, suscripción, exportación de datos, IA en plan Pro y borrado de cuenta. Necesita Supabase local con `pnpm seed`;
usa el servidor de `pnpm dev` si está en marcha o lo arranca. Si Playwright no encuentra Chromium, ejecuta `pnpm exec playwright install chromium`.

---

## 7. Despliegue en Vercel

1. Sube el repositorio a GitHub e impórtalo en https://vercel.com/new (detecta Next.js; no hace falta configuración extra).
2. En **Settings → Environment Variables** añade (Production y Preview):

   | Variable | Valor |
   |---|---|
   | `NEXT_PUBLIC_SITE_URL` | `https://tu-dominio.es` |
   | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | De Supabase |
   | `SUPABASE_SECRET_KEY` | De Supabase (secreta) |
   | `ANTHROPIC_API_KEY`, `AI_MODEL_FAST`, `AI_MODEL_SMART`, `AI_DAILY_LIMIT`, `AI_PER_MINUTE` | IA (no pongas `AI_MOCK`) |
   | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_MONTHLY`, `STRIPE_PRICE_YEARLY` | Stripe |
   | `PRO_PRICE_MONTHLY_EUR`, `PRO_PRICE_YEARLY_EUR`, `FREE_FLASHCARD_LIMIT` | Precios mostrados y límite gratuito |
   | `RESEND_API_KEY`, `EMAIL_FROM` | Correo al tutor |

   Las variables `NEXT_PUBLIC_*` se incrustan al compilar: si las cambias, vuelve a desplegar.
3. Despliega y configura tu dominio. Vercel sirve todo por HTTPS; la app añade HSTS, CSP y el resto de cabeceras de seguridad (`next.config.ts`).
4. Actualiza las URL de Supabase Auth (paso 2.4), el proveedor de Google y el endpoint del webhook de Stripe (paso 3.6) con el dominio final.
5. Recomendado: elige una región de funciones en la UE (*Settings → Functions → Region*, p. ej. `fra1`) cerca de tu base de datos.

---

## 8. Antes de publicar (lista de comprobación)

- [ ] **Textos legales** (`src/content/legal/`): completa el responsable (`[Nombre o razón social] · [NIF] · [Dirección] · [correo]`)
      y haz que un profesional revise la política de privacidad, los términos y el flujo de consentimiento parental.
- [ ] **Teléfonos de ayuda** (`src/app/ayuda/` y `messages/es.json` → `crisis`): verifica que siguen vigentes
      (024, 112, Teléfono de la Esperanza 717 003 717, Fundación ANAR 900 20 20 10, 016).
- [ ] Firma los acuerdos de encargado del tratamiento (DPA) con Supabase, Vercel, Stripe, Anthropic y Resend.
- [ ] Stripe en modo *live*: nuevas claves, precios y endpoint de webhook.
- [ ] `AI_MOCK` sin definir y `ANTHROPIC_API_KEY` con límites de gasto en la consola de Anthropic.
- [ ] SMTP propio en Supabase Auth.
- [ ] Revisa la traducción inglesa (`messages/en.json`) si vas a ofrecer el idioma.

---

## 9. Estructura y decisiones

```
src/app/(auth)        entrar, registro, recuperar, nueva-contrasena, completar-perfil, pendiente-tutor
src/app/(app)         inicio, estudios, organizacion, bienestar, perfil (requiere sesión)
src/app/api           ai/* (IA), stripe/* (checkout, portal, webhook), cuenta/* (exportar, borrar)
src/app/tutor         consentimiento parental (público, por enlace)
src/app/ayuda         recursos de ayuda en España (público)
src/app/legal         privacidad y términos
src/components        UI común, navegación y escena 3D (solo se carga en Inicio)
src/features/*        acciones de servidor, consultas y componentes por área
src/lib/domain        lógica pura y testeada (SM-2, notas, "Tu día", plan de examen, sobrecarga, rachas, crisis…)
src/lib/ai            cliente de Anthropic (solo servidor), prompts, esquemas, simulación y guardas
src/lib/stripe        cliente y sincronización de suscripciones
src/lib/supabase      clientes de servidor, navegador, admin (solo servidor) y proxy de sesión
supabase/migrations   esquema SQL con RLS en todas las tablas
messages/             textos (es completo; en preparado)
tests/                unit, integration (RLS) y e2e (Playwright)
scripts/seed.ts       cuentas y datos de ejemplo
```

- **Reglas de "Tu día"** (`src/lib/domain/today-rules.ts`): poco sueño o ánimo/energía bajos reducen la carga al 60 % y priorizan lo urgente;
  examen en menos de 7 días aumenta el estudio de forma progresiva; 3 o más días sin pausas activas generan una sugerencia amable;
  estrés alto sostenido activa el modo carga alta. La revisión del domingo detecta semanas sobrecargadas. La interfaz siempre explica el porqué.
- **Privacidad**: datos de salud solo con consentimiento explícito; nunca se registran en logs; solo se envían a la IA cuando usas esa función y has
  dado el consentimiento específico (se puede retirar en Perfil). Exportación completa en JSON y borrado definitivo desde Perfil → Mis datos.
- **Accesibilidad**: navegación por teclado, foco visible, contraste AA, `prefers-reduced-motion` y modo sin animación (formas planas en lugar del 3D).
