# Manual de Frontend — Programa Maestría (Código Maestria)

> **Todo lo visual está aquí** (Cristian, 1 nov): las maquetas aprobadas en `maquetas/` y este manual con la marca y el índice de pantallas. Si hace falta algo visual, **se mira la maqueta**; si la app y la maqueta no coinciden, se avisa a Cristian. El plan (`Programa-maestria-plan.md`, fuera del repo) solo lleva lo que falta y cómo se trabaja.
> Origen: `Pantallas.md` y las secciones de marca y pantallas del plan (1 nov). Las 19 maquetas se aprobaron el 30 oct («Todo OK») y están construidas en la app (Fases 1–8 y L, comprobadas en local a 390, 768, 1280 y 1440 px).

## 1. Cómo ver las maquetas
- Abrir con un servidor local desde la raíz del repo: `python3 -m http.server -d Frontend/maquetas 4220` (✅ probado el 1 nov) y entrar en `http://localhost:4220/inicio.html` (también `classroom.html`, `clase.html`…). ⚠️ Antes se servían con la entrada `maquetas` del `launch.json` de la Biblioteca; esa ruta ya no vale.
- Abajo a la derecha, los botones de la maqueta cambian entre **Club** y **Completo** y entre **claro** y **oscuro** (también con `?plan=completo` y `?tema=oscuro` en la URL).
- Las **capturas** (206 PNG, `<pantalla>-<plan>-<tema>-<ancho>.png`, a 1280 y 390 px) **no están en el repo** (118 MB): están en el Mac, en `PROYECTOS/GENERAL/Programa Maestria/maquetas-capturas/`.
- Ejemplo común a las maquetas: Ana, del Club, alta el lunes 2 nov; «hoy» es el viernes 22 ene (semana 12, 81 días). Títulos, fases y número de clases: los reales de la demo; los textos de los bloques son de ejemplo.

## 2. Pantallas

| # | Pantalla | Maqueta | Estado |
|---|---|---|---|
| 1 | Login, solicitar acceso (con código), crear contraseña, recuperar: tarjeta de cristal claro y pestañas «Entrar \| Solicitar acceso»; mismos textos | `maquetas/acceso-v2b.html` (`?pantalla=login`, `solicitar`, `codigo`, `recibida`, `crear`, `recuperar`, `error`; antes `acceso.html`, 30 oct) | Aprobada por Jose (28 nov) |
| 2 | Planes y pagar (con la casilla de desistimiento) | `maquetas/planes.html` | Aprobada (30 oct) |
| 3 | Bienvenida (con "¿Mago o Maga?") | `maquetas/bienvenida.html` (`?paso=1…5`) | Aprobada (30 oct) |
| 4 | Inicio (como la Biblioteca: bienvenida + clase destacada, "01 · Tu nivel" con las 5 insignias —sustituye a las 4 tarjetas pequeñas—, "Empieza por aquí", tu ruta, esta semana y aviso "Nueva clase") | `maquetas/inicio.html` | Aprobada (30 oct) |
| 5 | Classroom: «Continúa donde lo dejaste» y «Tu avance», tarjetas con estado y «x de y», próximas semanas en lista con su fecha; sin fases ni buscador propio | `maquetas/classroom-v2.html` (antes `classroom.html`, 30 oct) | Aprobada (2 nov) |
| 6 | Clase «Estudio»: ruta arriba, título y «Te llevas»; vídeo y acciones en una tarjeta; lista del módulo al lado y a la misma altura desde 1.200 px (debajo del vídeo y plegada por debajo); contenido en una tarjeta con pestañas; barra fija en móvil | `maquetas/clase-v3b.html` (datos reales de M02 · clase 04; antes `clase-v2.html`, 2 nov) | Aprobada por Jose (28 nov) |
| 7 | Sistemas y guía de un sistema (con usuario de GitHub) | `maquetas/sistemas.html` y `sistema.html` | Aprobada (30 oct) |
| 8 | Calendario, popup "¿Qué te gustaría ver en esta clase?" y grabaciones | `maquetas/calendario.html` (`?directo=1`) | Aprobada (30 oct) |
| 9 | Maestro | `maquetas/maestro.html` | Aprobada (30 oct) |
| 10 | Simulador de ventas | `maquetas/simulador.html` | Aprobada (30 oct) |
| 11 | Ranking (formato juego) | `maquetas/ranking.html` | Aprobada (30 oct) |
| 12 | Perfil, nivel y certificados | `maquetas/perfil.html` | Aprobada (30 oct) |
| 13 | Popup de subir de plan | En `maquetas/marca.js` (`abrirPopup`), copiado de la beta; se abre desde cualquier 🔒 o con `?popup=1` | Aprobada (30 oct) |
| 14 | Acceso pausado y franja de impago | `maquetas/pausado.html` y `?impago=1` en cualquier pantalla | Aprobada (30 oct) |
| 15 | Panel: Resumen, Solicitudes, Alumnos y ficha | `maquetas/panel.html` y `panel-alumnos.html` (`?ver=solicitudes`) | Aprobada (30 oct) |
| 16 | Panel: Contenido (árbol con arrastrar y soltar, editor de clase) | `maquetas/panel-contenido.html` (`?vista=drip`; pestañas del editor con `?pestana=`: datos, video, transcripcion, generar y vista; las otras 8, en la Fase 3) | Aprobada (30 oct) |
| 17 | Panel: Entregables, Anuncios, Directos, IA, Simulador, Sistemas, Equipo, Ajustes | `maquetas/panel-gestion.html` (`?tab=`) | Aprobada (30 oct) |
| 18 | Biblioteca dentro de Programa (las 10 secciones de §7.20) | `maquetas/biblioteca.html` + grupo plegable "Biblioteca" en el menú | Aprobada (30 oct) |
| 19 | Insignias de los 5 niveles (game-icons.net, CC BY 3.0: Lorc y Delapouite) | `maquetas/insignias.js` (se ven en Inicio) | Aprobadas (30 oct) |

**Para todas:** menú lateral más fino y elegante que el de la Biblioteca (§3 del plan): **224 px** (plegado 72 px), iconos de 18 px y texto de 13,5 px, ya puesto en `marca.css` (30 oct), aprobado. **Desde el 2 nov** (`maquetas/marca-v2.css`, como dashboard.eternity.llc): en escritorio el menú es una tarjeta de cristal flotante (12 px del borde, radio 24 px) y el fondo lleva 4 manchas, **solo azules de la marca** (nada de rojo), con la bandera de EE. UU. encima (Cristian).

**Lo que tiene hoy la app** (todas hechas):

Cada pantalla igual a su maqueta y a la marca (§3 de este manual). Todas hechas y comprobadas en local (Fases 1–8 y L).

**Alumno:** login, solicitar acceso, crear y recuperar contraseña · bienvenida «Mago/Maga» (primer acceso) · Inicio (continuar, clase destacada, tu nivel, clases, tu ruta y «04 · Esta semana» con próximo directo, mini ranking y último entregable) · Classroom · Clase (vídeo, resumen, tu tarea y entregable, recursos, skills, mis notas) · recurso de la Biblioteca · Sistemas y su guía (solo completo) · Calendario y directos (solo completo) · Maestro (respuestas guardadas primero, usos de IA del día) · Ranking por niveles · Mis notas (`/notas`) · Perfil · notificaciones · buscador · certificados por nivel · Comunidad (**se queda la demo**, Cristian 31 oct) · popup de subir de plan (Club) · Simulador de ventas (solo completo) · planes y páginas legales · `/pausado` (página aparte, sin menú) · aviso de cookies · error y 404.

**Panel (`/admin`, por rol):** Resumen · Solicitudes · Alumnos y ficha (con CSV de alumnos, progreso y entregables) · Contenido (árbol, drip, editor por pestañas, Generar con IA) · Respuestas de Maestro · Sistemas · Directos · Entregables · Equipo · Anuncios · Simulador · IA (gasto) · Ajustes (emails, niveles, IA, planes y pagos, puntos, directos, popup).

## 3. Marca (lo que se aplica, con valores exactos)
Origen: `branding.md` + los CSS leídos. **Tema claro por defecto**, con botón ☀️/🌙 que se recuerda.

### 3.1 Colores (variables CSS en `src/styles/base.css`)
| Variable | Claro (por defecto) | Oscuro |
|---|---|---|
| `--navy` (fondo) | `#eef3fb` | `#030a22` |
| `--navy-2` | `#ffffff` | `#071338` |
| `--blue` (acción, no cambia) | `#0070f8` | `#0070f8` |
| `--sky` (destacado, «IA») | `#0062d6` | `#4da3ff` |
| `--glow` (etiquetas, iconos) | `#0058c4` | `#8cc6ff` |
| `--ink` (texto) | `#0b1a33` | `#dce7f7` |
| `--muted` | `#55667f` | `#8ea3c4` |
| `--line` | `rgba(0,70,160,.16)` | `rgba(91,156,225,.22)` |
| `--glass` | `rgba(255,255,255,.62)` | `rgba(255,255,255,.045)` |
| `--glass-2` | `rgba(255,255,255,.92)` | `rgba(255,255,255,.08)` |

**Colores de apoyo:**
- WhatsApp: `#4be38a` (oscuro) / `#0f7a3f` (claro).
- En directo: `#ff3b5c` con brillo.
- Error: `#ff8f8f` / `#c62828`.
- Hecho: `#1aa486` → `#2fd9a5`.
- Huecos de prompt: `rgba(255,200,60,.2)`, texto `#ffd36b` (claro: `#8a5a00`).
- Usos / rutas (`--c` en rgb): azul `77,163,255`, morado `164,107,255`, verde `32,201,151`, naranja `255,154,60`, rosa `255,95,162`.

**Las tarjetas que van sobre imagen o sobre azul oscuro (vídeo, CTA, modal izquierdo) se quedan oscuras con texto blanco también en claro.**

### 3.2 Tipografía
- **Fuentes:** Inter 400–800 y JetBrains Mono 500–600 (ya se cargan con `next/font` en `src/app/layout.tsx` ✅).
- **Tamaños:**
  - Titular de portada: `clamp(32px, 4.2vw, 52px)`, 700, `-.035em`, interlínea 1.03.
  - h2 de sección: `clamp(26px, 3.4vw, 38px)`, 700, `-.025em` (en móvil 26 px, peso 600).
  - h3 de tarjeta: 15–19 px, `-.01em`.
  - Texto: 14–16 px, interlínea 1.5.
  - Lectura: 16.5 px, interlínea 1.7 (`#c9d6ea` en oscuro, `#2a3a53` en claro).
  - Botón: 13–15 px, 700.
  - Etiqueta mono: 11 px, MAYÚSCULAS, `.08em`, en `--glow`.
  - Cifra grande: 30–44 px, `-.04em`.
- **Reglas:** cuanto más grande el texto, más negativa la interletra. Botones sin mayúsculas. Nada de cursiva. «IA», nunca «AI» (excepciones: el nombre del módulo "Director AI" y la respuesta "Ya vendí servicios de AI" de la Biblioteca, que usa GHL).
- **Nombre de marca:** **"Código Maestria"** en todo (pie, emails, `<title>` de cada página, certificados, textos legales). Solo el **logo** escribe "MaestrIA" con "IA" en azul (Cristian, 30 oct).

### 3.3 Forma visual (los "ángulos")
- **Radios:**
  - tarjetas: 22 px (18 en móvil);
  - campos y bloques: 14–16 px;
  - píldoras: 999 px;
  - popups: 28 px (24 px arriba en la hoja móvil);
  - prompts: 18 px;
  - placas de logo: 15 px.
- **Ángulos de los degradados:**
  - cristal `160deg` (`--glass-2 → --glass`);
  - iconos de ruta `135deg`;
  - tarjeta de siguiente paso `150deg`;
  - barras de progreso `90deg` (`--blue → --glow`).
- **Luces:**
  - fondo con cuatro manchas (`radial-gradient` en `.fondo`, 2 nov): `--blue` .26 arriba a la izquierda, `--sky` .26 arriba a la derecha, `--blue` .20 abajo y `--glow` .14 en el centro (en oscuro, .34 / .20 / .20 / .06). Solo azules de la marca;
  - CTA con dos `radial-gradient` (85% 20% y 10% 110%) sobre `#040c2a`.
- **Cristal:** `backdrop-filter: blur(18px) saturate(140%)`, borde `--line`, sombra `inset 0 1px 0 rgba(255,255,255,.08), 0 20px 50px -20px rgba(0,0,0,.6)` (en claro: `inset … .9, 0 14px 36px -18px rgba(10,40,90,.28)`).
- **Movimiento:** 0,2–0,3 s. Las tarjetas suben 4 px y el borde pasa a `rgba(77,163,255,.5)`; los botones suben 1 px. Con `prefers-reduced-motion` no hay animaciones.
- **Iconos:** de línea, 24×24, `stroke-width` 2 (1.8 en el menú), 16–20 px. Se mantiene el `Icon.tsx` de Programa (trazados de Lucide) y se añaden los de la Biblioteca que falten (rutas, MCP, etc.).
- **Espacios:**
  - contenido máximo 1200 px con 16 px de margen;
  - lectura 760–820 px;
  - entre secciones 90 px (56 px en móvil);
  - entre tarjetas 14–18 px.
- **Cortes de pantalla:** 1023 (menú en cajón), 900 (rejillas de 4 a 2), 720 (cabecera de borde a borde), 560 (una columna y carruseles), 430 (cabecera solo con el logo).

### 3.4 Comunicación (ángulos de mensaje y voz)
- **Ángulo central** (de la Biblioteca): **"Vender Sistemas IA en USA"**, resultados concretos con clientes de EE. UU. y la IA como palanca.
- **Ángulo propio de Programa:** "No veas 1.000 horas: dale 1.000 horas a la IA". Se usa en la bienvenida, en Inicio y en el botón "Copiar para Claude".
- **Voz:** español neutro, tuteo, frases cortas. Sin voseo (hoy hay "Pegá… describí" y "Contá" en Programa). "Crack" solo en momentos de cercanía (bienvenida, felicitaciones), como en el formulario de la Biblioteca.
- **Botones:** verbo + flecha ("Continuar →", "Copiar para Claude", "Enviar entregable →").
- **Títulos de sección:** etiqueta mono numerada + título ("01 · Resumen" → "En corto").

### 3.5 Componentes que se crean en React (`src/components/ui/`)
`Glass`, `Boton` (principal/secundario/blanco), `Chip` + `Chips` (filtro con contador), `Etiqueta` (`.tipo`), `TituloSeccion` (mono + h2 + "Ver todos"), `BuscadorSeccion`, `ListaRecogida` ("Ver todos (N)"), `Pasos` (marcables con barra), `BloquePrompt` (copiar + huecos), `Aviso`, `Ficha`, `UsosTarjetas`, `IrDirectoA` (botones en escritorio, lista numerada en móvil), `IndiceFijo` (≥1360 px), `TarjetaCTA`, `Modal`/`HojaMovil` (hoja inferior en móvil con `94dvh` y bloqueo del fondo en iPhone, copiando la lógica ya probada de `web/programa.js`), `PlacaLogo`, `BarraProgreso`, `Candado`.

> **Excepción a `branding.md` (decidida para Programa):** tema **claro** por defecto (la regla 3 de `branding.md` dice «fondo oscuro por defecto»): que nadie la «arregle». Logo: `web/logo.png` de la Biblioteca; en la app, `public/marca/logo.png`.
