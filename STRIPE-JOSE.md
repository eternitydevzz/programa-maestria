# Plan para José: conectar Stripe (modo prueba) en Programa Maestría

## 🚀 Para el lanzamiento (2 nov) — lo primero que hay que hacer
> Lo prepara Claude el 1 nov. **Decisiones de Cristian:** cuenta de Stripe **compartida** (TrudSales LLC), cobrar **siempre en USD**, nombre público **«Código Maestria»**. Nada de claves en el repo ni en el chat.

Hoy en academy el pago dice **«Los pagos todavía no están activados»**: el proyecto de Vercel nuevo (Pro, equipo «Eternity Group») **no tiene las claves de Stripe**.

1. **Precios en modo real:** crear en modo real los mismos 7 precios del §4.1 (USD) y poner sus ID en `ajustes.precios.real` (como el §4.5, cambiando `{prueba}` por `{real}`). **Hoy los 7 están a `null`** (comprobado el 1 nov): con `sk_live_` y sin esto, nadie puede pagar.
2. **Webhook de producción** en modo real: `https://academy.codigomaestria.com/api/webhooks/stripe`, los 5 eventos del §4.3 y **API `2026-10-28.endive`** (la de la cuenta es `2024-10-28.acacia`: hay que fijarla). Mientras academy tenga la protección de Vercel, la URL lleva `?x-vercel-protection-bypass=…` con el secreto del **Pro** (el viejo del Hobby ya no sirve); al quitar la protección (Cristian dice «lanza»), sin él.
3. **Claves en Vercel Pro** (proyecto `programa-maestria` del equipo Eternity Group): `STRIPE_SECRET_KEY` (`sk_live_…`) y `STRIPE_WEBHOOK_SECRET` (el `whsec_` del webhook real) en **Production**; las de prueba (`sk_test_` y su `whsec_`) en **Preview**. Por la entrada estándar (§4.4) y **redesplegar** producción.
4. **Mirar el webhook de prueba** `we_1UWhYS…`: si acumula errores desde el 31 oct (la URL lleva el bypass viejo), ponle el secreto del Pro o desactívalo.
5. **Cobrar siempre en USD:** desactivar **Adaptive Pricing** (hoy en España sale en EUR).
6. **Nombre público** «Código Maestria» (hoy «TrudSales LLC») y en el **portal** «Código Maestria» (hoy «Código MaestrIA»).
7. **Smart Retries a 7 días** y **recibos de pago** activados (solo se cambian en modo real).
8. **Un pago real pequeño** (Club mensual) con tarjeta propia → entra en la app → **reembolsarlo** y cancelar la suscripción. Comprobar en el Checkout el aviso legal de abajo del botón («Al pagar aceptas los Términos…», añadido el 1 nov) y que los enlaces `/terminos` y `/privacidad` abren.
9. **Cancelar lo que quede de las pruebas** (modo prueba): `jose-club-mensual@test.dev`, Club anual de `+anual`, schedule de `+plazos` (§ «Queda para José»). Y comprobar que no queda **ningún cobro activo del Club antiguo** (`club.codigomaestria.com`).
10. Avisar a Cristian: «Stripe listo», con cada punto OK/KO.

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

## 2. Antes de empezar (José tiene acceso a todo lo de Eternity: GitHub, Vercel, Supabase)
1. **Repo:** clona `eternitydevzz/programa-maestria` y cámbiate a la rama `Jose`.
2. **⚠️ Identidad de git, OBLIGATORIO antes de cualquier commit** (solo en este repo):
   ```
   git config --local user.name "eternitydevzz"
   git config --local user.email "336098555+eternitydevzz@users.noreply.github.com"
   ```
   Vercel está en plan **Hobby** (cuenta `cristianortizmaestria-9940`, proyecto `programa-maestria`) y **bloquea** los despliegues de commits de otro autor (se quedan en `BLOCKED` sin ningún registro).
3. **Claves de producción:** nunca en el repo ni en el chat. Para tenerlas en local: `vercel link` (proyecto `programa-maestria`) y `vercel env pull .env.produccion.local --environment=preview`, o pídele a Cristian su `.env.produccion.local` por AirDrop. `.env.local` es solo para la base local (Docker).
4. **Secreto de «Protection Bypass for Automation»:** Vercel → proyecto `programa-maestria` → Settings → Deployment Protection. Si no existe, créalo. Lo necesitas para entrar en academy (§3) y para el webhook (§4.3).
5. **Admin en academy:** pide a Cristian que te invite desde Panel → Equipo (rol admin) para revisar los alumnos de tus pruebas, o usa su cuenta con él delante.

## 3. Cómo entrar en academy (está protegida)
Abre una vez en tu navegador (cambia `SECRETO` por el del punto 2.4):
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

### 4.4 Claves en Vercel (las pones tú)
- `STRIPE_SECRET_KEY` = `sk_test_…`
- `STRIPE_WEBHOOK_SECRET` = `whsec_…`
- Entorno: **Preview** (todas las ramas). **No** poner `STRIPE_API_BASE` (es solo para el stripe-mock local).
- Comando: `printf '%s' "$VALOR" | vercel env add NOMBRE preview` (el valor por la entrada estándar, nunca escrito en el comando ni en el chat). Guárdalas también en tu `.env.produccion.local`.
- Después **vuelve a desplegar** `desarrollo` para que las lea: academy sirve la rama `desarrollo`, así que basta un push a `desarrollo` (con la identidad del §2.2) o un *redeploy* del último despliegue en Vercel.

### 4.5 ID de precio en la base
- El panel **solo enseña** los ID (Panel → Ajustes → Planes y pagos: «real · prueba»), no deja editarlos. Se guardan en la base, en `ajustes.precios` → `prueba`.
- En el SQL Editor de Supabase, proyecto `programa-maestria` (organización eternitydevzz), cambiando cada `price_…`:
  ```sql
  update public.ajustes set valor = jsonb_set(valor, '{prueba}', '{"club_mensual":"price_…","club_anual":"price_…","completo_unico":"price_…","completo_2m":"price_…","completo_3m":"price_…","completo_4s":"price_…","completo_8s":"price_…"}'::jsonb)
  where clave = 'precios';
  ```
- Comprueba en Panel → Ajustes → Planes y pagos que salen los 7 nuevos después del « · ».

### 4.6 Pruebas en academy (con tarjetas de prueba de Stripe)
Usa emails reales que reciban la invitación (por ejemplo alias `tu+club@gmail.com`): desde el 31 oct, toda cuenta que nace de un pago en modo prueba queda como cuenta de prueba y no va a GHL. `@test.dev` no sirve (el dominio no existe y Supabase rechaza la invitación). Para cada caso, comprueba **en la app** y **en Stripe → Webhooks** (respuesta 200):
1. **Club mensual** con `4242 4242 4242 4242` → vuelve a `/pago-hecho`, se crea la cuenta (le llega la invitación de Supabase) y en Panel → Alumnos sale con plan Club.
2. **Club anual**, **completo pago único** y **un plazo** (por ejemplo 2 × $1.020) → el plazo queda como *schedule* con 2 cobros en Stripe.
3. **Pago que falla:** tarjeta `4000 0000 0000 0341` (se puede guardar pero falla al cobrar) → el alumno pasa a «aviso de impago» y ve la franja roja. El paso a «pausado» lo hace el cron `accesos`, que en Vercel Hobby **no corre solo**: lánzalo a mano con `vercel curl /api/cron/accesos --deployment <url-del-despliegue> -- -H "Authorization: Bearer $CRON_SECRET"` (`CRON_SECRET` está en Vercel / `.env.produccion.local`).
4. **Portal:** desde Perfil → gestionar pago abre el portal de Stripe y vuelve a `/perfil`.
5. **Cancelación** desde el portal → «cancela al final» del periodo.
6. **Subir de plan** del Club al completo («Pasar al programa completo» en Perfil → `/planes#pagar`) → descuento del último mes.
Anota en cada caso: qué hiciste, qué salió y la captura si algo falla.

### 4.7 Entregar
- En la rama `Jose`: un commit con tus notas al final de este archivo (sección «Resultado»), **sin claves**. Si cambias código, explica por qué.
- Si has cambiado código, pasa lint, tipos y Vitest (`npx eslint .`, `npx tsc --noEmit -p .`, `npx vitest run`) y deja que la CI pase en tu rama. Junta en `desarrollo` solo con el OK de Cristian.
- Avisa a Cristian: «Stripe listo», con la lista de pruebas OK/KO.

## 5. Reglas
- Nada en modo real (`sk_live_`), ni pagos reales, ni claves en el repo o en el chat.
- No borres nada (datos de la base, precios viejos, despliegues) sin preguntar a Cristian.
- Si algo no está claro, pregunta antes de hacerlo.

## Resultado
*31 oct 2026 · José (con Claude). Sin claves. No se ha cambiado código.*

### Resumen
**Stripe está bien conectado y el flujo de pago funciona de punta a punta.** Del 4.6: 5 pruebas OK y 1 KO por un fallo de código (4.6.5). Hay que limpiar datos de prueba (ver abajo).

### ❌ Fallo de código: la cancelación desde el portal no se refleja en la app (4.6.5)
- Al cancelar en el portal, Stripe pone **`cancel_at` = fin del periodo** y deja **`cancel_at_period_end: false`** (comprobado en la suscripción y en el evento `evt_1UWiNfBNRNIy6KElHZgC7I3g`). `webhook.ts:157` solo mira `cancel_at_period_end`, así que el alumno sigue «ACTIVO», no ve que se cancela y no se encola el email 17.
- Stripe sí la cancelará el 30 nov (llegará `customer.subscription.deleted`). Lo que falla es solo lo que se ve en la app mientras tanto.
- **Arreglo propuesto (no hecho):** en `suscripcionCambiada`, tratar también `sub.cancel_at` (no nulo) como «cancela al final», y quitarlo cuando vuelva a `null`. Con su test.

### ⚠️ Los emails `@test.dev` del plan no sirven para probar compras
- Con `jose-club-mensual@test.dev`, Supabase rechaza la invitación: **400 `email_address_invalid`** (log de Auth, 19:18 UTC). **`test.dev` no existe** (DNS: NXDOMAIN). Ningún email `@test…` puede recibir la invitación para crear la contraseña.
- Las pruebas se hicieron con **alias reales de Gmail de José** (`jsegomeez+club/+anual/+unico/+plazos@gmail.com`), decisión de José. Las invitaciones llegan, así que el email por defecto de Supabase sí envía a Gmail.
- **Consecuencia:** esas 4 cuentas **no están marcadas como prueba** (`es_prueba=false`) y cada alta encoló un aviso en `eventos_ghl` (`alumnos.ts:32`). **Hay que borrarlas (cuentas, perfiles, filas de `eventos_ghl`) antes de que se envíen a GHL.** No he borrado nada.
- `alumnos.ts:21` esconde el mensaje real de Supabase («No se pudo crear la cuenta»); con el mensaje se habría visto la causa al momento.
- **Queda colgando:** suscripción Club **activa (prueba)** de `jose-club-mensual@test.dev` (cliente `cus_VXnN8oa6jLDOoG`) que la app no tiene. Stripe reintenta `evt_1UWhmsBNRNIy6KElBCxiemum` hasta 3 días y cada intento queda en «error» en `eventos_stripe`. No la he cancelado.

### Pasos
| Paso | Estado | Prueba |
|---|---|---|
| 2.1–2.2 Repo, rama `Jose`, identidad git | OK | `git config --local` → `eternitydevzz` |
| 2.3 Claves en local | A medias | `vercel env pull` funciona, pero las 7 variables de Supabase/`CRON_SECRET`/`SITE_URL`/`ADMIN_EMAIL`/`CODIGO_SECRETO` son «Sensitive» y salen como `[SENSITIVE]`. Sin `CRON_SECRET` no se puede lanzar el cron del 4.6.3. |
| 2.4 Secreto de bypass | OK | Ya existía (1, de automatización). Sin él: 302 al login de Vercel. Con él: llega a la app. |
| 2.5 Admin en academy | Pendiente | Cristian tiene que invitar a José (Panel → Equipo). |
| §3 Entrar en academy | OK | Con la cookie de bypass, `/login` → 200. |
| 4.1 Siete precios | OK | Cuenta **TrudSales LLC** (`acct_1QK3Z2BNRNIy6KEl`), modo prueba. Un producto por precio («Código Maestria · …», metadata `app=codigo-maestria`, `clave=…`). Importe, moneda, tipo e intervalo comprobados uno a uno. |
| 4.2 Ajustes | A medias | Portal: OK, ya estaba (facturas y cambiar tarjeta sí; cambiar plan no; cancelar **al final del periodo**, que hace falta para 4.6.5). «Si fallan todos los reintentos → cancelar»: OK, ya estaba. **Smart Retries** (ahora 8 intentos en 2 semanas; el plan pide 7 días) y **recibos de pago** (ahora desactivados): **solo se pueden cambiar en modo real** y valen para toda la cuenta. No se han tocado; quedan para el lanzamiento. |
| 4.3 Webhook | OK | `we_1UWhYSBNRNIy6KEl6uls7a4t` («brilliant-voyage»): los 5 eventos, **API `2026-10-28.endive`** (la del código), URL con el secreto de bypass (comprobado por huella SHA-256). |
| 4.4 Claves en Vercel | OK | `STRIPE_SECRET_KEY` (`sk_test_`) y `STRIPE_WEBHOOK_SECRET` en Preview (todas las ramas, sensitive), por la entrada estándar. Redeploy del despliegue de academy (`dpl_7eghMVQm2J5gfn8LyUAZFp2PUqRX`), **sin push a `desarrollo`**. Una firma falsa da «Firma no válida» (antes, «Falta la firma»). |
| 4.5 ID en la base | OK | `ajustes.precios.prueba` con los 7 ID nuevos (SQL Editor, José). `real` sigue con todo a `null`. No se ha visto en el Panel (falta el 2.5). |

| Clave | ID de precio |
|---|---|
| club_mensual ($47/mes) | `price_1UWh71BNRNIy6KEl2j5A7Lqk` |
| club_anual ($470/año) | `price_1UWh7OBNRNIy6KElz442RNTK` |
| completo_unico ($1.997) | `price_1UWh7VBNRNIy6KEl8WIypTuL` |
| completo_2m ($1.020/mes) | `price_1UWh7bBNRNIy6KElQi8popV5` |
| completo_3m ($700/mes) | `price_1UWh7mBNRNIy6KEl4u2IhioB` |
| completo_4s ($510/semana) | `price_1UWh7sBNRNIy6KElBn3s9rVN` |
| completo_8s ($260/semana) | `price_1UWh84BNRNIy6KElcx5RrrBO` |

### 4.6 Pruebas
| # | Prueba | Resultado | Qué se hizo y qué salió |
|---|---|---|---|
| 1 | Club mensual, 4242 | **OK** | Con `@test.dev`: KO (ver arriba). Con `jsegomeez+club@gmail.com`: `/planes` → Checkout $47 → `/pago-hecho`. Webhook `invoice.paid` «ignorado» (correcto) y `checkout.session.completed` «aplicado». Llega la invitación; se crea la contraseña y se entra. Perfil: **Club Código Maestria, ACTIVO, próximo cobro 30 nov 2026**. No visto en Panel → Alumnos (falta el 2.5). |
| 2 | Club anual, pago único, plazo | **OK** | `+anual` $470 (suscripción activa), `+unico` $1.997 (sin suscripción), `+plazos` 2 × $1.020: **schedule `sub_sched_1UWiE7…` activo del 31 oct al 31 dic con `end_behavior: cancel`** (2 cobros). Los 3 `checkout.session.completed` «aplicado». Las sesiones se crearon con `POST /api/pago/checkout` sin sesión (como un visitante) y se pagaron en el navegador. |
| 3 | Pago que falla (0341) | **OK (sin cron)** | En el portal se añadió la 0341 como predeterminada. Como la 0341 solo falla al renovar, se forzó un cobro: factura de $47 ligada a la suscripción del Club (API, modo prueba) → `card_declined`. `invoice.payment_failed` «aplicado» → Perfil con **franja roja «Tu pago falló…»** y estado **PAGO PENDIENTE**. Después, la 4242 de nuevo y factura pagada → `invoice.paid` «aplicado» → **vuelve a ACTIVO** sin franja. **No probado: el paso a «pausado»** (cron `accesos`), porque falta `CRON_SECRET` en local. Efecto secundario: un primer intento con `billing_cycle_anchor` movió el inicio del periodo de 19:37 a 19:52 (sin factura). |
| 4 | Portal desde Perfil | **OK** | «Gestionar pago» abre `billing.stripe.com` («Código MaestrIA: gestiona tu membresía»): plan, tarjeta, facturas, cancelar; **sin cambiar de plan**. «Volver» lleva a **`/perfil`**. Cambiar la tarjeta funciona. |
| 5 | Cancelación desde el portal | **KO (app)** | En Stripe: OK («Se cancela el 30 nov», disponible hasta el fin del periodo). En la app: sigue **ACTIVO** (ver «Fallo de código»). |
| 6 | Subir del Club al completo | **OK** | «Pasar al programa completo» lleva a `/planes#pagar` (**no hay popup** como dice el plan). Checkout: **«Descuento por tu Club» −$47 → $1.950** (`sube_de_plan: true`). `checkout.session.completed` y `customer.subscription.deleted` «aplicado»; **el Club queda cancelado en Stripe**. Perfil: **Programa completo, ACTIVO, acceso hasta el 30 abr 2027**; se desbloquean Calendario y Sistemas. |

### Otros hallazgos (no tocados)
- **La cuenta de Stripe es compartida** (PropAI, BRRRR Analyzer, «standard» y otra app `club.codigomaestria.com`, que tiene su propio webhook). Nuestro webhook recibirá también los `checkout.session.completed` de esas apps: no traen `metadata.opcion`, así que `pagoCompletado` lanza un error → 500 y reintentos de Stripe, y cada uno queda como «error» en `eventos_stripe`. Habría que ignorarlos (p. ej. si no hay `opcion`, «ignorado») o usar una cuenta de Stripe aparte.
- **Adaptive Pricing activado en la cuenta:** el Checkout se abre en EUR (43,81 €) para quien está en España. En la prueba se eligió USD a mano. El evento trae `amount_total` 4700 `usd`.
- En el Checkout el cliente ve el nombre **«TrudSales LLC»**, no Código Maestria.
- **`/terminos` y `/privacidad` dan 404**, y son las páginas que enlaza la casilla obligatoria antes de pagar.
- Quedó un producto anterior «Código MaestrIA» ($47/mes, 22 oct) en la cuenta. No se ha tocado.
- `vercel link` creó un `.env.local` que solo lleva `VERCEL_OIDC_TOKEN` (ignorado por git).
- La versión de API por defecto de la cuenta de Stripe es **`2024-10-28.acacia`**. Fijar el webhook a `2026-10-28.endive` es imprescindible; si se crea otro webhook, hay que fijarla también.
- Con la versión `2026-10-28.endive`, `subscriptions.update({billing_cycle_anchor: 'now'})` da «Invalid object» (el campo cambió de forma). No lo usa la app; solo afecta a pruebas manuales.
- El texto del Perfil dice que el portal deja «cambiar a anual»; el portal (como pide el plan) no deja cambiar de plan.
- Perfil: se queda unos segundos en «Cargando…»; y el bloque «Acceso a los repos» sale sin el estilo de tarjeta.
- En el pago único, Stripe ofrece también Scalapay, Bancontact y EPS (métodos de la cuenta), no solo tarjeta.
- Datos de prueba creados en Stripe (modo prueba): 7 productos/precios, el webhook, clientes y suscripciones de `jsegomeez+…@gmail.com` y de `jose-club-mensual@test.dev`, la tarjeta 0341 guardada en el cliente `+club` y una factura extra de $47 («Prueba 4.6.3»).
- **Secretos:** por error se imprimió en la sesión de trabajo 1 carácter del secreto de bypass y 2 del `whsec_` (no están en el repo), y una captura con el bypass entero (ya borrada). Recomendado: regenerar el secreto de bypass al acabar las pruebas (y poner el nuevo en la URL del webhook) y rotar el `whsec_` del webhook.

## Arreglado por Claude (31 oct, rama `desarrollo`, commit 8e1a027)
| Hallazgo de José | Qué se hizo | Prueba |
|---|---|---|
| 4.6.5 cancelar desde el portal no se ve | El webhook mira también `cancel_at` (los plazos no cuentan) | `probar-webhooks.mjs` G2 y G3 + 4 tests de Vitest |
| Pagos de otras apps de la cuenta → 500 y reintentos | `checkout.session.completed` sin `metadata.opcion` → «ignorado» (200) | G4 + 2 tests |
| Cuentas con email real en modo prueba no salían como prueba | Alta desde un pago `livemode: false` → `es_prueba` y sin aviso a GHL | G5 |
| `alumnos.ts` escondía el motivo de Supabase | El error guarda el motivo (solo lo ven el equipo y `eventos_stripe`) | revisado |
| `/terminos` y `/privacidad` 404 | Páginas provisionales; el texto real va antes del lanzamiento | 200 en local |
| Perfil: «cambiar a anual» y repos sin tarjeta | Texto corregido; la tarjeta usa el estilo de Sistemas | captura en local |
| 4 cuentas `jsegomeez+…` en producción | Borradas con su perfil, suscripciones, `eventos_ghl`, `emails_salida` y `aceptaciones_pago` (OK de Cristian) | recuento a 0 |

## Queda para José
- ~~**Stripe (modo prueba):** cancelar la suscripción colgada de `jose-club-mensual@test.dev` (`cus_VXnN8oa6jLDOoG`) y las de `jsegomeez+club` y `+anual`~~ **Hecho (José, 31 oct, 20:22 UTC):** canceladas `jose-club-mensual@test.dev`, `+anual` y también **`+plazos`** (faltaba en la lista; tenía un 2.º cobro de prueba el 30 nov; se canceló su schedule). `+club` ya estaba cancelada desde la subida de plan. Los 3 `customer.subscription.deleted` llegaron «ignorado» (200). Queda el reintento de Stripe del checkout de `jose-club-mensual@test.dev` (`evt_1UWhmsBNRNIy6KElBCxiemum`): sigue dando error (ahora con el motivo de Supabase) hasta que Stripe deje de reintentar (3 días).
- **Portal de Stripe:** el título dice «Código MaestrIA»; la marca escrita es «Código Maestria» (solo el logo lleva «IA» en azul). Cambiarlo en la configuración del portal.
- **Sin probar en academy:** el paso a «pausado» del cron `accesos` (4.6.3; en local sí, caso E). Claude puede lanzarlo con `CRON_SECRET` cuando haya una cuenta de prueba en impago.
- **Datos que quedan:** `eventos_stripe` guarda los eventos de tus pruebas con tus emails dentro: se quedan como registro (Cristian, 31 oct).
- **Secretos:** rotar el `whsec_` del webhook. El secreto de bypass cambia solo con el paso a Vercel Pro de Eternity; entonces hay que poner la URL nueva en el webhook y las 2 claves de Stripe en el proyecto nuevo.
- **Lanzamiento:** Smart Retries a 7 días y recibos (solo en modo real), nombre público «TrudSales LLC» → Código Maestria, Adaptive Pricing (EUR) y métodos de pago extra; o una cuenta de Stripe solo para esto. Decide Cristian.
- **No arreglado aún:** el Perfil tarda unos segundos en «Cargando…» en academy. **Sin medir** (ni en local ni en academy). Lo único comprobado: Vercel y Supabase están en la misma región (iad1 / East US), así que no es eso. Se mide después del cambio a Vercel Pro.

## Resultado del lanzamiento (2 nov, José con Claude)
*Sin claves. No se ha cambiado código. Hecho con Playwright en el Chrome de José; José pegó a mano las 4 claves y el bypass (Claude no las vio) y lanzó el SQL en Supabase.*

### ❌ Fallos y pendientes (primero)
- **Siguen cobrando suscripciones del sistema antiguo (modo real):** 2 activas de «MaestrIA Membership» (creadas el 28 oct) y 1 de «Club MaestrIA» que cancela sola el 23 nov. No se han tocado: decide Cristian.
- **Cuenta `jsegomeez+lanzamiento@gmail.com` (pago real de $0,50):** nació como alumno **real** (no `es_prueba`, el pago era real). Según el código, su alta encola el aviso a GHL y los emails; no se ha mirado en la base. Suscripción cancelada y reembolsada. Borrarla necesita el OK de Cristian.
- **Cambios de cuenta que afectan a todas las apps de TrudSales** (PropAI, BRRRR…): Adaptive Pricing apagado en Checkout, nombre público «Código Maestria», recibos de pago activados, Smart Retries 8 intentos en 1 semana.
- **Smart Retries:** la política guardada es «8 veces en 1 semana», pero la línea de abajo sigue diciendo «Después de 14 días · Enviar correo a un miembro del equipo». Sin aclarar si es otra automatización.
- **Portal real (compartido):** «Los clientes pueden cambiar de plan» está activado, pero solo para BRRRR Analyzer Pro/Elite; nuestros productos no están, así que nuestros alumnos no deberían poder cambiar. **No visto** el portal real desde academy.
- En el Checkout real aparece **Cash App Pay** (método extra; queda para «Después»).
- Modo prueba: 3 suscripciones activas del producto antiguo «Código MaestrIA» (23 oct, emails `@prueba.test`/`@ejemplo.com`), de la app vieja. No tocadas.
- **Rastros de las comprobaciones:** 4 filas en `aceptaciones_pago` con `jsegomeez+comprobacion@gmail.com` y 4 Checkouts reales sin pagar (caducan solos en 24 h).
- El webhook de Preview apunta a la URL fija de la rama `Jose` (`programa-maestria-git-jose-…vercel.app`): si se borra la rama, deja de funcionar.
- **Sin comprobar:** el `SITE_URL` de Preview (si es academy, tras pagar en Preview se vuelve a academy, no a la Preview).
- La carpeta local seguía enlazada al Vercel Hobby viejo (`.vercel/project.json`); no se usó la CLI.
- **Secretos:** durante el trabajo, la `sk_test_` de la cuenta quedó un momento escrita en un archivo local de Playwright (ignorado por git) y se borró; nunca pasó por el chat. Rotarla es opcional (afecta también a las pruebas de las otras apps).

### Tabla
| Punto | OK/KO | Prueba |
|---|---|---|
| 1. Claves en Vercel Pro | OK | API de Vercel: `STRIPE_SECRET_KEY` y `STRIPE_WEBHOOK_SECRET` en Production y en Preview, las 4 «sensitive». Production redesplegada (`dpl_ANaJC4…`): el Checkout lee `ajustes.precios.real` y crea sesiones `cs_live_` → la clave es la real. Preview de `Jose` redesplegada (`dpl_2DDj4z…`). |
| 2a. Webhook real | OK | `we_1UXQTt…` «codigo-maestria-academy», `https://academy.codigomaestria.com/api/webhooks/stripe` (sin bypass, academy es pública), API `2026-10-28.endive`, solo los 5 eventos. 3 entregas, 3 × 200 (2 «aplicado» + `invoice.paid`). |
| 2b. Webhook de prueba | OK | `we_1UWhYS…` renombrado «codigo-maestria-preview» → Preview de `Jose` con el bypass del Pro (huella SHA-256 igual). Reenvío de `evt_1UWjjz…` → 200 «ignorado». |
| 3. 7 precios reales | OK | Copiados de prueba a real (`app=codigo-maestria`, `clave=…`); IDs abajo. `ajustes.precios.real` con los 7 (SQL de José); `prueba` sin cambios. |
| 4a. Solo USD | OK | Adaptive Pricing apagado. Checkout real: «47,00 US$», sin EUR (antes 43,66 €). |
| 4b. Nombre «Código Maestria» | OK | Nombre público cambiado (razón social y extracto bancario «TRUDSALES» sin tocar). Checkout real: «Código Maestria». Portal de prueba: «Código Maestria: gestiona tu membresía». |
| 4c. Recibos | OK | «Pagos que se han efectuado correctamente» activado (comprobado tras recargar). |
| 4d. Smart Retries 7 días | OK con duda | 8 reintentos en 1 semana; si fallan todos → cancelar (ya estaba). Ver la duda de arriba. |
| 5. Pago real pequeño | OK | Precio temporal $0,50 → pago real `pi_3UXR5o…` (20:40) → webhook «aplicado» → llega la invitación (José) → reembolsado (20:42; Stripe no devuelve su comisión) → suscripción cancelada (20:44, webhook «aplicado») → Club otra vez a $47 (Checkout real) → precio de $0,50 archivado. |
| 6a. Suscripciones de prueba | OK | Modo prueba: ninguna activa de los productos «Código Maestria · …». |
| 6b. Rotar `whsec_` | OK | Rotado el del webhook de prueba (José) y puesto en Preview; el reenvío da 200 con el secreto nuevo. El real es nuevo de hoy. |

| Clave | ID real |
|---|---|
| club_mensual ($47/mes) | `price_1UXQhTBNRNIy6KElUeTRkEOD` |
| club_anual ($470/año) | `price_1UXQiBBNRNIy6KEldICitofe` |
| completo_unico ($1.997) | `price_1UXQiSBNRNIy6KElpYA3Vegw` |
| completo_2m ($1.020/mes) | `price_1UXQijBNRNIy6KElkAG3mxMK` |
| completo_3m ($700/mes) | `price_1UXQj1BNRNIy6KEle6uyaIhl` |
| completo_4s ($510/semana) | `price_1UXQjKBNRNIy6KEltrYiT7hH` |
| completo_8s ($260/semana) | `price_1UXQjcBNRNIy6KEluRz6IDJ2` |
| (archivado) Club $0,50 temporal | `price_1UXR3mBNRNIy6KElvYR3XXXX` |
