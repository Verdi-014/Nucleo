# Núcleo

Panel de vida para estudiantes: organiza tu semana, estudia con método y cuida tu energía.

Stack: Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Supabase (Auth + Postgres + RLS) · next-intl.
Fases posteriores: Three.js (solo Inicio), Stripe y la API de Anthropic.

> README provisional (fase 1). La guía completa de Stripe, Anthropic y despliegue en Vercel llega en la fase 7.

## Puesta en marcha local

Requisitos: Node 22+, pnpm 10+ y Docker en marcha.

```bash
pnpm install
cp .env.example .env.local      # y rellena los valores que imprime el siguiente paso
pnpm db:start                   # Supabase local (Postgres, Auth, Mailpit) + migraciones
pnpm dev                        # http://localhost:3000
```

- Correos de autenticación en local (recuperar contraseña): Mailpit en http://127.0.0.1:54324
- Correo al tutor (menores de 14): sin `RESEND_API_KEY`, el enlace se imprime en la consola de `pnpm dev`.
- Google OAuth en local: crea credenciales OAuth en Google Cloud con la URI de redirección
  `http://127.0.0.1:54321/auth/v1/callback` y rellena `SUPABASE_AUTH_EXTERNAL_GOOGLE_*` antes de `pnpm db:start`.

## Scripts

| Comando | Qué hace |
|---|---|
| `pnpm dev` | Servidor de desarrollo |
| `pnpm test` | Tests unitarios (Vitest) |
| `pnpm typecheck` | Genera tipos de rutas y comprueba TypeScript |
| `pnpm lint` | ESLint |
| `pnpm db:reset` | Recrea la base local aplicando todas las migraciones |

## Estructura

```
src/app/(auth)      entrar, registro, recuperar, nueva-contrasena, completar-perfil, pendiente-tutor
src/app/(app)       inicio, estudios, organizacion, bienestar, perfil  (requiere sesión)
src/app/tutor       consentimiento parental (público, por enlace)
src/app/ayuda       recursos de ayuda en España (público)
src/app/legal       privacidad y términos (borradores: revisar antes de publicar)
src/features/*      acciones de servidor, esquemas zod y formularios por área
src/lib/domain      lógica pura con tests (edad, y en fases siguientes SM-2, notas, reglas de "Tu día")
src/lib/supabase    clientes de servidor, navegador, admin (solo servidor) y proxy de sesión
supabase/migrations esquema SQL con RLS en todas las tablas
messages/           textos (es completo, en en preparación)
```
