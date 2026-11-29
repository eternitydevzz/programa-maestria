-- Exámenes de módulo (Fase 4, 27 nov; Jose: «que las preguntas tengan sentido»). Generado con
-- scripts/examenes-a-sql.mjs desde data/examenes (ahí está la clase de la que sale cada pregunta).

-- M07 · Examen de Crear webs con IA
with m as (select id from public.modulos where codigo = 'M07'),
     nuevas as (select $json$[
 {
  "p": "Siguiendo el método del módulo, ¿cuánto te cuesta tener la primera web de un negocio publicada?",
  "o": [
   "Unas dos semanas y un diseñador",
   "Unos 3 mensajes y unos 30 minutos",
   "Un mes aprendiendo a programar",
   "Un día entero y una plantilla de pago"
  ],
  "c": 1,
  "e": "Buscas una web que te guste, le pides a Claude que copie su estilo y la rellene con los datos del negocio, y la publicas: 3 mensajes y unos 30 minutos."
 },
 {
  "p": "Vas a hacer la web de un cliente y quieres que se vea bien desde el primer mensaje. ¿De dónde sale el diseño?",
  "o": [
   "De una web que te gusta, copiando su estilo",
   "De lo primero que se le ocurra a Claude",
   "De una plantilla genérica igual para todos",
   "De un dibujo que el cliente hace a mano"
  ],
  "c": 0,
  "e": "El primer paso es buscar una web que te guste y pedirle a Claude que copie su estilo. Así no dependes de lo que se le ocurra a la IA."
 },
 {
  "p": "¿Con qué rellenas la web del negocio para no inventarte los textos ni las fotos?",
  "o": [
   "Con textos de ejemplo que cambias después",
   "Con fotos de bancos de imágenes gratuitos",
   "Con su Instagram y sus datos de Google",
   "Con lo que el cliente te dicte por teléfono"
  ],
  "c": 2,
  "e": "Claude rellena la web con el Instagram y los datos de Google del negocio: información real del cliente, sin inventar nada."
 },
 {
  "p": "La web ya está hecha. ¿Dónde la publicas para que se vea en internet?",
  "o": [
   "En GitHub, que guarda el código",
   "En Supabase, que guarda los datos",
   "En el chat de Claude, compartiendo el enlace",
   "En Vercel, que la publica en internet"
  ],
  "c": 3,
  "e": "La web se publica en Vercel. GitHub guarda el código y Supabase guarda datos, pero ninguno de los dos la publica."
 },
 {
  "p": "Llevas días puliendo una sola web para que sea perfecta. ¿Qué dice el módulo de esto?",
  "o": [
   "Que la web es el producto de enganche: no busques la perfecta",
   "Que está bien: una web perfecta vende sola",
   "Que hay que contratar a un diseñador para acabarla",
   "Que conviene rehacerla entera con otro estilo"
  ],
  "c": 0,
  "e": "No busques la web perfecta: es el producto de enganche. Lo que importa es hacer muchas, porque cuantas más hagas, más vendes."
 },
 {
  "p": "Si quieres vender más webs, ¿qué te conviene según el módulo?",
  "o": [
   "Hacer una sola al mes, pero muy cuidada",
   "Hacer muchas: cuantas más hagas, más vendes",
   "Esperar a que los clientes te escriban solos",
   "Subir mucho el precio de cada web que hagas"
  ],
  "c": 1,
  "e": "Como cada web se hace en 3 mensajes y unos 30 minutos, la clave es el volumen: cuantas más hagas, más vendes."
 },
 {
  "p": "El cliente quiere cambiar el texto de un botón. ¿Cómo lo cambias con Claude?",
  "o": [
   "Rehaces la web entera desde el primer mensaje",
   "Buscas a mano la línea exacta en el código",
   "Lo señalas en la vista previa y escribes lo que quieres",
   "Le pides al cliente que lo cambie él en Vercel"
  ],
  "c": 2,
  "e": "Para cambiar cualquier detalle, lo señalas en la vista previa y escribes lo que quieres. No hace falta tocar el código ni rehacer la web."
 },
 {
  "p": "Ya has terminado los cambios de la web. ¿Qué pides antes de entregarla?",
  "o": [
   "Nada: si se ve bien, ya está lista",
   "Que Claude añada más secciones por si acaso",
   "Que cambie el estilo para que sea distinta",
   "Una auditoría para que el código quede limpio y rápido"
  ],
  "c": 3,
  "e": "Al terminar, pides una auditoría para que el código quede limpio y rápido. Que se vea bien no significa que por dentro esté bien hecho."
 },
 {
  "p": "El cliente quiere que su web se vea en empresa.com y no en una dirección de Vercel. ¿Qué haces?",
  "o": [
   "Conectas su dominio propio a Vercel",
   "Publicas la web otra vez en GitHub",
   "Cambias el nombre del proyecto en Claude",
   "Le dices que eso no se puede hacer"
  ],
  "c": 0,
  "e": "Conectas un dominio propio, como empresa.com, a Vercel, que es donde está publicada la web."
 },
 {
  "p": "¿Cuál es el orden de trabajo que enseña el módulo para una web?",
  "o": [
   "Dominio, diseño a mano y después el contenido",
   "Copiar estilo y rellenar, publicar, ajustar y auditar",
   "Aprender a programar, diseñar y luego publicar",
   "Auditar primero y luego copiar el estilo"
  ],
  "c": 1,
  "e": "Copias el estilo de una web y la rellenas con los datos reales, la publicas en Vercel, cambias los detalles señalándolos en la vista previa, pides la auditoría y conectas el dominio."
 }
]$json$::jsonb as p),
     cambiado as (update public.tests t set preguntas = (select p from nuevas), titulo = 'Examen de Crear webs con IA'
                  from m where t.modulo_id = m.id returning t.id)
insert into public.tests (modulo_id, titulo, preguntas, estado)
select m.id, 'Examen de Crear webs con IA', (select p from nuevas), 'publicada' from m
where not exists (select 1 from cambiado);
