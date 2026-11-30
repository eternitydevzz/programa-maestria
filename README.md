# Código Maestria · plataforma de alumnos

La academia en línea de Código Maestria: clases en vídeo, exámenes, niveles y ranking, comunidad, Sistemas, Maestro (asistente con IA), certificados y panel de administración.

Producción: https://academy.codigomaestria.com (Vercel, se despliega desde `main`).

## Con qué está hecha

- **Next.js 16** (App Router) + React 19 + TypeScript
- **Supabase**: base de datos Postgres con RLS, auth y Storage (`supabase/migrations`)
- **Stripe**: pagos y portal del cliente
- **Bunny**: vídeos de las clases
- **Resend**: emails · **GHL**: avisos al CRM · **Anthropic**: Maestro · **Sentry**: errores
- **Crons de Vercel** (`vercel.json`): emails, GHL, accesos, drip, directos, niveles, inactivos y limpieza

## Arrancar en local

Hace falta Node 24, la [CLI de Supabase](https://supabase.com/docs/guides/cli) y Docker.

```bash
npm ci
supabase start                 # base local con las migraciones y supabase/seed.sql
cp .env.example .env.local     # y rellenar los valores
node --env-file=.env.local scripts/crear-cuentas-prueba.mjs
npm run dev
```

Para entrar sin escribir contraseña con una cuenta de prueba: `node --env-file=.env.local scripts/entrar-local.mjs [admin|alumna|…]`.

Las variables que se validan al arrancar están en `src/lib/entorno.ts`.

## Comprobar antes de subir

```bash
npm run lint
npm run typecheck
npm test            # Vitest
npm run test:rls    # pruebas de permisos (supabase/pruebas/rls_*.sql) contra la base local
npm run build
```

El CI (`.github/workflows/ci.yml`) pasa todo esto en cada push y en cada PR.

## Dónde está cada cosa

| Carpeta | Qué hay |
|---|---|
| `src/app/(plataforma)` | Pantallas del alumno y panel `admin/` |
| `src/app/api` | Rutas de la API: pagos, webhooks, crons, vídeo, PDFs |
| `src/lib` | Lógica: `acciones/` (server actions), `datos/`, `pagos/`, `correo/`, `ia/`, `niveles/`… |
| `src/components` | Componentes por sección |
| `supabase/` | Migraciones, seed y pruebas RLS |
| `data/` | Contenido del programa en JSON (módulos, guías, exámenes) |
| `scripts/` | Scripts de terminal (sembrar, importar, cuentas de prueba, revisar exposición) |
