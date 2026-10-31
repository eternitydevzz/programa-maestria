# Plan para José: conectar Stripe (modo prueba) en Programa Maestría

> Rama de trabajo: **`Jose`** (sale de `desarrollo`, commit `0aa7dca`). Fecha: 31 oct 2026. Lo prepara Claude para Cristian.
> Todo en **modo prueba** de Stripe (`sk_test_…`). No toca cobros reales. Producción con `sk_live_` va en el lanzamiento, no ahora.

## 1. Qué es esto y qué hay ya
- **App:** Next.js 16 + Supabase. Web de prueba: **https://academy.codigomaestria.com** (protegida con el login de Vercel; ver §3).
- **El código de pagos YA EXISTE** (se hizo en local con stripe-mock). No hay que programarlo, hay que **conectarlo** y **probarlo**:
  - `src/lib/pagos/precios.ts`: las 7 formas de pago.
  - `src/app/api/pago/checkout/route.ts`: crea el Checkout (pago único → `mode: payment`; Club y plazos → `mode: subscription`). Vuelve a `SITE_URL/pago-hecho` o `SITE_URL/planes`.
  - `src/app/api/pago/portal/route.ts`: portal del cliente (vuelve a `SITE_URL/perfil`).
  - `src/app/api/webhooks/stripe/route.ts` + `src/lib/pagos/webhook.ts`: el webhook. Cada evento una sola vez (tabla `eventos_stripe`); **ignora los eventos de otro entorno** (`livemode`): con `sk_test_` solo acepta eventos de prueba. Los plazos se convierten en un *subscription schedule* que se cancela solo al cobrar la última cuota.
  - `src/lib/stripe/cliente.ts`: los ID de precio se leen de la base (`ajustes.precios.prueba` o `.real` según la clave), **no del código**.
- **Base de datos de producción:** Supabase, proyecto `programa-maestria` (ref `kjnyvoxiqvyayxxjimru`). Hoy `ajustes.precios.prueba` tiene ID falsos (`price_mock_…`) de las pruebas locales.
- **Emails:** todavía no hay Resend. El webhook solo pone los emails en cola (no falla por eso); el alta del alumno manda la invitación de Supabase (servicio por defecto, limitado).

## 2. Lo que necesitas de Cristian antes de empezar (no por chat ni email abierto)
1. **Acceso al repo** `eternitydevzz/programa-maestria` en GitHub (colaborador), o trabajar en el Mac de Cristian.
2. **Acceso a Stripe** (modo prueba) de la cuenta que decida Cristian.
3. **El secreto de «Protection Bypass for Automation» de Vercel** (Vercel → proyecto `programa-maestria` → Settings → Deployment Protection). Sirve para que Stripe y tú podáis entrar en academy, que está protegida. Si no está creado, Cristian lo crea ahí.
4. **Una cuenta de admin en academy** para revisar en el panel los alumnos que crean tus pagos de prueba (Cristian te invita desde Panel → Equipo). Opcional: acceso a la organización de Supabase si quieres guardar tú los ID de precio (§4.5).
5. ⚠️ **Vercel (cuenta gratuita Hobby) no deja añadir miembros**: tú no puedes poner variables en Vercel. Las 2 claves de Stripe (§4.4) se las pasas a Cristian por un canal seguro y él (con Claude) las pone en Vercel. **Nunca** las subas al repo.

## 3. Cómo entrar en academy (está protegida)
Abre una vez en tu navegador (cambia `SECRETO` por el del punto 2.3):
`https://academy.codigomaestria.com/?x-vercel-set-bypass-cookie=true&x-vercel-protection-bypass=SECRETO`
Deja una cookie y ya puedes navegar. ⚠️ Comprueba que funciona; si no, avisa a Cristian.

## 4. Pasos
### 4.1 Crear los 7 precios en Stripe (modo prueba, USD)
| Clave para la app | Importe | Tipo de precio en Stripe |
|---|---|---|
| `club_mensual` | $47 | Recurrente, **cada mes** |
| `club_anual` | $470 | Recurrente, **cada año** |
| `completo_unico` | $1.997 | **Pago único** |
| `completo_2m` | $1.020 | Recurrente, **cada mes** (la app lo corta sola a las 2 cuotas) |
| `completo_3m` | $700 | Recurrente, **cada mes** (3 cuotas) |
| `completo_4s` | $510 | Recurrente, **cada semana** (4 cuotas) |
| `completo_8s` | $260 | Recurrente, **cada semana** (8 cuotas) |

Apunta cada ID (`price_…`) con su clave.

### 4.2 Ajustes del panel de Stripe (modo prueba)
- Billing → Revenue recovery: **Smart Retries 7 días** y, si todo falla, **cancelar la suscripción**.
- Settings → Billing → **Customer portal**: activado; el cliente puede **cambiar la tarjeta y ver facturas**, **no** cambiar de plan.
- Settings → Emails: **recibos de pago** activados.

### 4.3 Webhook
- Endpoint: `https://academy.codigomaestria.com/api/webhooks/stripe?x-vercel-protection-bypass=SECRETO` (sin el secreto, Vercel corta la llamada de Stripe).
- Eventos (solo estos 5): `checkout.session.completed`, `invoice.paid`, `invoice.payment_failed`, `customer.subscription.updated`, `customer.subscription.deleted`.
- Guarda el **signing secret** (`whsec_…`).

### 4.4 Claves para Vercel (las pone Cristian, §2.5)
- `STRIPE_SECRET_KEY` = `sk_test_…`
- `STRIPE_WEBHOOK_SECRET` = `whsec_…`
- Entorno: **Preview** (todas las ramas). **No** poner `STRIPE_API_BASE` (es solo para el stripe-mock local).
- Después hay que **volver a desplegar** `desarrollo` para que las lea (un `git push` a `desarrollo` o un redeploy).

### 4.5 ID de precio en la base
- El panel **solo enseña** los ID (Panel → Ajustes → Planes y pagos: «real · prueba»), no deja editarlos. Se guardan en la base, en `ajustes.precios` → `prueba`.
- **Lo normal:** pasa a Cristian los 7 `price_…` con su clave (no son secretos) y Claude los guarda en la base de producción.
- **Si tienes acceso a Supabase** (Cristian te invita a la organización): en el SQL Editor del proyecto `programa-maestria`, cambiando cada `price_…`:
  ```sql
  update public.ajustes set valor = jsonb_set(valor, '{prueba}', '{"club_mensual":"price_…","club_anual":"price_…","completo_unico":"price_…","completo_2m":"price_…","completo_3m":"price_…","completo_4s":"price_…","completo_8s":"price_…"}'::jsonb)
  where clave = 'precios';
  ```
- Comprueba en Panel → Ajustes → Planes y pagos que salen los 7 nuevos después del « · ».

### 4.6 Pruebas en academy (con tarjetas de prueba de Stripe)
Usa emails de prueba que acaben en `@test.dev` (la app los marca como cuentas de prueba). Para cada caso, comprueba **en la app** y **en Stripe → Webhooks** (respuesta 200):
1. **Club mensual** con `4242 4242 4242 4242` → vuelve a `/pago-hecho`, se crea la cuenta (le llega la invitación de Supabase) y en Panel → Alumnos sale con plan Club.
2. **Club anual**, **completo pago único** y **un plazo** (por ejemplo 2 × $1.020) → el plazo queda como *schedule* con 2 cobros en Stripe.
3. **Pago que falla:** tarjeta `4000 0000 0000 0341` (se puede guardar pero falla al cobrar) → el alumno pasa a «aviso de impago» y ve la franja roja. El paso a «pausado» lo hace el cron `accesos`, que en Vercel Hobby **no corre solo**: Claude lo lanza a mano con `CRON_SECRET`.
4. **Portal:** desde Perfil → gestionar pago abre el portal de Stripe y vuelve a `/perfil`.
5. **Cancelación** desde el portal → «cancela al final» del periodo.
6. **Subir de plan** del Club al completo (popup) → descuento del último mes.
Anota en cada caso: qué hiciste, qué salió y la captura si algo falla.

### 4.7 Entregar
- En la rama `Jose`: un commit con tus notas al final de este archivo (sección «Resultado»), **sin claves**. Si cambias código, explica por qué.
- ⚠️ Vercel Hobby **bloquea** los despliegues de commits de otro autor. No pasa nada en tu rama; Cristian/Claude juntan tu trabajo en `desarrollo`.
- Avisa a Cristian: «Stripe listo», con la lista de pruebas OK/KO.

## 5. Reglas
- Nada en modo real (`sk_live_`), ni pagos reales, ni claves en el repo o en el chat.
- No borres nada (datos de la base, precios viejos, despliegues) sin preguntar a Cristian.
- Si algo no está claro, pregunta antes de hacerlo.

## Resultado
*(José: rellena aquí al terminar.)*
