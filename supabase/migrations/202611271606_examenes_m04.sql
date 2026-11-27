-- Exámenes de módulo (Fase 4, 27 nov; Jose: «que las preguntas tengan sentido»). Generado con
-- scripts/examenes-a-sql.mjs desde data/examenes (ahí está la clase de la que sale cada pregunta).

-- M04 · Examen de Maestria Systems
with m as (select id from public.modulos where codigo = 'M04'),
     nuevas as (select $json$[
 {
  "p": "Quieres que algo busque clientes por ti entre negocios que acaban de abrir en EE. UU. ¿Qué sistema usas?",
  "o": [
   "Web Creator 360, que les hace y envía una web",
   "Jarvis OS, tu asistente personal en WhatsApp",
   "AutoGuiones PRO, que escribe guiones de vídeo",
   "Carrusel Creator Pro, que diseña carruseles"
  ],
  "c": 0,
  "e": "Web Creator 360 encuentra negocios que acaban de abrir en EE. UU., le hace a cada uno su propia web y se la envía por email. Si le gusta, deja su teléfono y te llega un aviso: tú llamas y cierras la venta."
 },
 {
  "p": "Con Web Creator 360, un negocio ha dejado su teléfono porque le gustó su web. ¿Qué te toca hacer a ti?",
  "o": [
   "Diseñarle otra web distinta desde cero",
   "Llamarle y cerrar la venta",
   "Esperar a que pague sin hablar con él",
   "Mandarle el código para que la publique"
  ],
  "c": 1,
  "e": "El sistema busca, crea la web y la envía. Cuando el negocio deja su teléfono te llega un aviso al móvil, y a ti solo te toca llamar y cerrar la venta."
 },
 {
  "p": "Necesitas dirigir la parte comercial: CRM, callers y closers, ventas, comisiones y pagos. ¿Qué instalas?",
  "o": [
   "Setter AI, que contesta los comentarios",
   "AutoGuiones PRO, con noticias de IA",
   "El Dashboard de Ventas en Supabase y Vercel",
   "Jarvis OS, que prepara contratos en Word"
  ],
  "c": 2,
  "e": "El Dashboard de Ventas es el panel para dirigir la parte comercial: CRM, equipo de callers y closers, ventas, comisiones y pagos. Claude crea la base de datos en Supabase y lo publica en Vercel."
 },
 {
  "p": "Le pides a Jarvis OS por WhatsApp un mensaje para un cliente. ¿Cuándo se envía?",
  "o": [
   "Al momento, en cuanto lo escribe",
   "A la hora en punto, de forma automática",
   "Cuando el cliente abre WhatsApp",
   "Solo cuando respondes «sí» y el número del borrador"
  ],
  "c": 3,
  "e": "Jarvis OS prepara mensajes, contratos en Word y enlaces de pago de Stripe, pero nada sale hasta que respondes «sí» y el número del borrador."
 },
 {
  "p": "Quieres tener cada día ideas de guiones sobre lo último en IA, con tu marca y tu tono. ¿Qué sistema usas?",
  "o": [
   "AutoGuiones PRO, que puntúa noticias y escribe guiones",
   "Web Creator 360, que busca negocios nuevos",
   "El Dashboard de Ventas, con su CRM",
   "Setter AI, que manda DMs con botones"
  ],
  "c": 0,
  "e": "AutoGuiones PRO trae noticias de IA cada 2 horas, las puntúa de 0 a 100 según lo útiles que son para tu negocio y te escribe guiones de Reels y YouTube con tu marca y tu tono, cada uno con su nota."
 },
 {
  "p": "AutoGuiones PRO ya te funciona en tu ordenador y quieres que trabaje solo las 24 horas. ¿Qué haces?",
  "o": [
   "Dejar el ordenador siempre encendido",
   "Publicarlo en Render al final",
   "Pasarlo a Carrusel Creator Pro",
   "Abrirlo cada 2 horas a mano"
  ],
  "c": 1,
  "e": "Primero lo instalas en tu ordenador, le enseñas tu marca y sacas tu primer guion. Si quieres que trabaje solo las 24 horas, al final lo publicas en Render."
 },
 {
  "p": "Quieres que Claude te acompañe paso a paso a montar tu agencia de IA, hasta tu oferta y tu landing. ¿Qué usas?",
  "o": [
   "Jarvis OS, el asistente de WhatsApp",
   "Carrusel Creator Pro, para tu marca",
   "El Constructor de Agencia IA y su mapa de 11 pasos",
   "Web Creator 360, para encontrar clientes"
  ],
  "c": 2,
  "e": "El Constructor de Agencia IA es una plataforma con un Mapa de Ruta de 11 pasos en la que Claude te ayuda a montar tu agencia, desde los problemas que resuelves hasta tu oferta, tu landing y una secretaria virtual de WhatsApp."
 },
 {
  "p": "Quieres que alguien conteste los comentarios de tus reels y cualifique a los leads por DM. ¿Qué instalas?",
  "o": [
   "El Dashboard de Ventas en Vercel",
   "AutoGuiones PRO con tu tono",
   "Carrusel Creator Pro en tu equipo",
   "Setter AI, con Claude conversando con ellos"
  ],
  "c": 3,
  "e": "Setter AI es tu propio servidor: contesta los comentarios de tus reels, manda DMs con botones y conversa con tus leads con Claude para cualificarlos y pasarles tu agenda."
 },
 {
  "p": "Acabas de instalar Setter AI. ¿Cómo compruebas que funciona de verdad?",
  "o": [
   "Comentando un reel desde otra cuenta",
   "Mirando que no haya errores en el código",
   "Preguntándole a Claude si funciona",
   "Esperando a que comente un cliente real"
  ],
  "c": 0,
  "e": "Al final haces la prueba real comentando desde otra cuenta: así ves que contesta el comentario y manda el DM como lo haría con un lead."
 },
 {
  "p": "En la instalación de estos sistemas, ¿qué te toca hacer a ti y qué hace Claude?",
  "o": [
   "Tú programas todo y Claude solo revisa el código",
   "Tú creas las cuentas y pegas las claves; Claude hace el resto",
   "Claude crea tus cuentas y paga por ti",
   "Contratas a un programador que lo instale"
  ],
  "c": 1,
  "e": "No hace falta saber programar: pegas los prompts en Claude Code y Claude te lleva de la mano. Tú solo creas tus cuentas, haces los pagos y pegas cada clave donde te dice."
 }
]$json$::jsonb as p),
     cambiado as (update public.tests t set preguntas = (select p from nuevas), titulo = 'Examen de Maestria Systems'
                  from m where t.modulo_id = m.id returning t.id)
insert into public.tests (modulo_id, titulo, preguntas, estado)
select m.id, 'Examen de Maestria Systems', (select p from nuevas), 'publicada' from m
where not exists (select 1 from cambiado);
