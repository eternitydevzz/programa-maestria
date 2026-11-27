-- Exámenes de módulo (Fase 4, 27 nov; Jose: «que las preguntas tengan sentido»). Generado con
-- scripts/examenes-a-sql.mjs desde data/examenes (ahí está la clase de la que sale cada pregunta).

-- M06 · Examen de Creación de Apps con IA
with m as (select id from public.modulos where codigo = 'M06'),
     nuevas as (select $json$[
 {
  "p": "Al terminar este módulo, ¿con qué te quedas?",
  "o": [
   "Tu primera app publicada, con base de datos y dominio",
   "Un título oficial de programador profesional",
   "Una lista de lenguajes aprendidos de memoria",
   "Una app en tu ordenador que nadie más puede ver"
  ],
  "c": 0,
  "e": "Empiezas desde cero, sin ser programador, y terminas con tu primera app publicada, con su base de datos, su diseño y su dominio, y sabiendo cómo venderla."
 },
 {
  "p": "En una app hecha con IA, ¿qué pieza escribe el código?",
  "o": [
   "Supabase, que guarda los datos",
   "Vercel, que publica en internet",
   "Claude Code, que lo escribe por ti",
   "GitHub, que guarda las versiones"
  ],
  "c": 2,
  "e": "De las 4 piezas, Claude Code escribe el código; GitHub lo guarda, Vercel lo publica en internet y Supabase guarda los datos."
 },
 {
  "p": "Quieres tener guardado el código de tu app y todas sus versiones. ¿Qué pieza usas?",
  "o": [
   "Vercel, para publicar la app",
   "GitHub, que guarda el código",
   "Supabase, para los usuarios",
   "Un CLAUDE.md muy detallado"
  ],
  "c": 1,
  "e": "GitHub es la pieza que guarda el código. Vercel lo publica, Supabase guarda los datos y el CLAUDE.md son instrucciones, no un sitio donde guardar el código."
 },
 {
  "p": "Tu app ya funciona en tu ordenador y quieres que cualquiera la abra en internet. ¿Qué pieza la publica?",
  "o": [
   "Supabase, que guarda sus datos",
   "GitHub, que guarda su código",
   "Claude Code, que la escribe",
   "Vercel, que la publica en internet"
  ],
  "c": 3,
  "e": "Vercel es la pieza que publica la app en internet. Las otras escriben el código (Claude Code), lo guardan (GitHub) o guardan los datos (Supabase)."
 },
 {
  "p": "Tu app tiene usuarios que se registran y guardan su información. ¿Dónde se guardan esos datos?",
  "o": [
   "En Vercel, junto a la web publicada",
   "En Supabase, la base de datos",
   "En GitHub, junto con el código",
   "En el plan.md del proyecto"
  ],
  "c": 1,
  "e": "Supabase es la pieza que guarda los datos de la app. GitHub guarda el código, no los datos de los usuarios, y Vercel solo publica."
 },
 {
  "p": "No quieres estar entrando en las webs de GitHub, Vercel y Supabase. ¿Qué haces?",
  "o": [
   "Conectarlas a Claude con sus CLI",
   "Contratar a alguien que entre por ti",
   "Dejar de usarlas y hacerlo todo a mano",
   "Guardar las contraseñas en el CLAUDE.md"
  ],
  "c": 0,
  "e": "Si conectas las herramientas a Claude con sus CLI, Claude las maneja por ti y no tienes que entrar en sus webs. Las contraseñas nunca van en el CLAUDE.md."
 },
 {
  "p": "Claude te dice que va a hacer tu app con Next.js. ¿Qué es Next.js?",
  "o": [
   "Un lenguaje que tienes que aprender antes",
   "Una base de datos para guardar usuarios",
   "Un framework: un kit ya montado para no empezar de cero",
   "Un servidor que publica la app en internet"
  ],
  "c": 2,
  "e": "Un lenguaje es el idioma de la app; un framework es un kit ya montado para no empezar de cero. Next.js no es un lenguaje, es un kit."
 },
 {
  "p": "¿Necesitas memorizar lenguajes y frameworks para crear apps con IA?",
  "o": [
   "Sí, todos, antes de empezar la primera",
   "Sí, al menos tres lenguajes de programación",
   "Solo si quieres usar Claude Code en la app",
   "No: con lo básico, Claude elige y tú lo entiendes"
  ],
  "c": 3,
  "e": "No hay que memorizar nada: con entender lo básico, Claude elige por ti y tú entiendes lo que te dice."
 },
 {
  "p": "Quieres que Claude te pregunte antes de programar y parta de plantillas de programadores. ¿Qué instalas?",
  "o": [
   "Superpowers, Ponytail y Spec Kit",
   "Solo un CLAUDE.md muy largo",
   "HeyGen y Zernio para la app",
   "Nada: le pides la app en una frase"
  ],
  "c": 0,
  "e": "Con Superpowers, Ponytail y Spec Kit, y tu fila del kit principiante según la app, Claude te pregunta antes de programar y parte de las plantillas que usan los programadores."
 },
 {
  "p": "¿Cuándo te conviene pasar del kit principiante al kit avanzado?",
  "o": [
   "Desde la primera app, para ir más rápido",
   "Cuando factures más de 10.000 al mes",
   "Nunca: el avanzado no sirve para nada",
   "Cuando tengas más de tres apps hechas"
  ],
  "c": 1,
  "e": "El kit avanzado, solo cuando factures más de 10.000 al mes. Antes, el principiante te da lo que necesitas sin complicarte."
 }
]$json$::jsonb as p),
     cambiado as (update public.tests t set preguntas = (select p from nuevas), titulo = 'Examen de Creación de Apps con IA'
                  from m where t.modulo_id = m.id returning t.id)
insert into public.tests (modulo_id, titulo, preguntas, estado)
select m.id, 'Examen de Creación de Apps con IA', (select p from nuevas), 'publicada' from m
where not exists (select 1 from cambiado);
