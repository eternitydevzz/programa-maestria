-- Exámenes de módulo (Fase 4, 27 nov; Jose: «que las preguntas tengan sentido»). Generado con
-- scripts/examenes-a-sql.mjs desde data/examenes (ahí está la clase de la que sale cada pregunta).

-- M05 · Examen de Creación de contenido con IA
with m as (select id from public.modulos where codigo = 'M05'),
     nuevas as (select $json$[
 {
  "p": "Hoy, con IA y tú solo, ¿cuánto tardas en crear un vídeo completo: guion, imagen, voz y publicación?",
  "o": [
   "Una semana, con un equipo entero",
   "Unas 3 horas por vídeo",
   "Menos de 30 minutos",
   "Un día entero grabando"
  ],
  "c": 2,
  "e": "Hace unos años hacía falta un equipo entero; hoy lo haces tú solo en menos de 30 minutos y sin grabarte cada vez."
 },
 {
  "p": "Te encanta cómo está editado el reel de otra cuenta y quieres editar los tuyos igual. ¿Qué haces?",
  "o": [
   "Copias el reel entero y lo subes como si fuera tuyo",
   "Usas el kit Crear Vídeos Pro para sacar su estilo y aplicarlo",
   "Le describes a Claude el estilo de memoria, sin el reel",
   "Contratas a quien editó ese reel para que haga los tuyos"
  ],
  "c": 1,
  "e": "Con el kit Crear Vídeos Pro, Claude saca el estilo de edición de cualquier reel (cortes, subtítulos, animaciones y b-rolls) y edita tus vídeos con ese estilo. Se copia el estilo, no el vídeo."
 },
 {
  "p": "Tu primer vídeo editado con IA ya tiene el estilo que quieres. ¿Qué haces para que todos salgan iguales?",
  "o": [
   "Empezar el estilo de cero en cada vídeo nuevo",
   "Pedirle a Claude que improvise un estilo distinto",
   "Crear un motor con ese estilo ya pulido",
   "Guardar solo el vídeo final en una carpeta"
  ],
  "c": 2,
  "e": "El primer vídeo es el que más cuesta. Cuando el estilo queda pulido, creas un motor y, a partir de ahí, todos los vídeos salen iguales sin volver a ajustarlo."
 },
 {
  "p": "Para sacar guiones que ya funcionan, ¿qué te da ScrapeCreators conectado a Claude?",
  "o": [
   "Vídeos tuyos ya grabados con una IA generativa",
   "Seguidores nuevos para la cuenta de tu cliente",
   "Plantillas de diseño listas para tus carruseles",
   "Reels del competidor transcritos y ordenados por likes"
  ],
  "c": 3,
  "e": "ScrapeCreators le da a Claude los reels de cualquier competidor, transcritos y ordenados por comentarios y likes. Así ves qué funciona y sacas decenas de guiones en minutos."
 },
 {
  "p": "Ya tienes decenas de guiones sacados con IA. Según la clase, ¿qué es lo que más importa ahora?",
  "o": [
   "El volumen: grabarlos en una tarde y publicar",
   "Grabar un solo vídeo perfecto cada mes",
   "Esperar a tener el equipo de grabación ideal",
   "Reescribir cada guion diez veces antes de grabar"
  ],
  "c": 0,
  "e": "Con ScrapeCreators sacas decenas de guiones en minutos y los grabas en una tarde: lo que importa es el volumen, no esperar a la perfección."
 },
 {
  "p": "Has visto un carrusel viral y quieres uno igual para tu marca. ¿Qué le das a Carrusel Creator Pro?",
  "o": [
   "Solo el nombre de tu marca y tu color",
   "El link del carrusel viral para hacerlo con tu marca",
   "Una foto tuya y que invente el texto",
   "Una plantilla vacía para rellenarla a mano"
  ],
  "c": 1,
  "e": "Con Carrusel Creator Pro le pasas el link de un carrusel viral y te lo devuelve con tu marca, tu cara y tu texto, listo para subir."
 },
 {
  "p": "¿Cuál es el truco para sacar mucho contenido con Carrusel Creator Pro?",
  "o": [
   "Hacer un carrusel al día, a mano y sin prisa",
   "Diseñarlos tú y que Claude solo ponga el texto",
   "Pedirle a Claude que use la app y haga 20 seguidos",
   "Subir siempre el mismo carrusel con otro color"
  ],
  "c": 2,
  "e": "En la app, Claude escribe y Codex diseña. El truco es pedirle a Claude que use la app y haga 20 carruseles seguidos: así sacas volumen en poco tiempo."
 },
 {
  "p": "Vas a entrenar tu clon en HeyGen. ¿Cómo deben ser los vídeos que le das?",
  "o": [
   "Con muchos gestos y moviendo bien la cabeza",
   "De frente y sin mover la cabeza",
   "De perfil, para que se vea bien la cara",
   "Con música de fondo para que suene mejor"
  ],
  "c": 1,
  "e": "La IA copia todo lo que ve. Por eso el clon se entrena con vídeos de frente y sin mover la cabeza: si te mueves o gesticulas de más, el clon lo repetirá."
 },
 {
  "p": "Quieres programar tus vídeos y responder por DM a quien comente una palabra clave. ¿Qué usas?",
  "o": [
   "Metricool para programar y ManyChat para los DM",
   "Una persona que conteste a mano cada mensaje",
   "HeyGen, que también publica los vídeos solo",
   "Zernio con Claude: programa y responde los DM"
  ],
  "c": 3,
  "e": "Con Zernio y Claude programas vídeos y carruseles, ves tu calendario en vivo y respondes por DM a quien comenta tu palabra clave, sin pagar Metricool ni ManyChat."
 },
 {
  "p": "Con Zernio conectado a Claude, ¿qué herramientas de pago te ahorras?",
  "o": [
   "HeyGen y ElevenLabs",
   "Metricool y ManyChat",
   "Canva y CapCut",
   "Vercel y Supabase"
  ],
  "c": 1,
  "e": "Zernio con Claude programa tus publicaciones y responde por DM a quien comenta tu palabra clave, sin pagar Metricool ni ManyChat."
 }
]$json$::jsonb as p),
     cambiado as (update public.tests t set preguntas = (select p from nuevas), titulo = 'Examen de Creación de contenido con IA'
                  from m where t.modulo_id = m.id returning t.id)
insert into public.tests (modulo_id, titulo, preguntas, estado)
select m.id, 'Examen de Creación de contenido con IA', (select p from nuevas), 'publicada' from m
where not exists (select 1 from cambiado);

-- M06 · Examen de Creación de Apps con IA
with m as (select id from public.modulos where codigo = 'M06'),
     nuevas as (select $json$[
 {
  "p": "Ya tienes instalados Superpowers, Ponytail y Spec Kit. ¿Qué haces antes de programar tu app?",
  "o": [
   "Programarla primero y hacer el plan cuando ya funcione",
   "El brainstorming con Claude hasta tener el plan aprobado",
   "Comprar el dominio y publicarla cuanto antes en Vercel",
   "Instalar también el kit avanzado para ir más rápido"
  ],
  "c": 1,
  "e": "Con el kit instalado, Claude te pregunta antes de programar: haces el brainstorming de tu app hasta tener el plan aprobado y solo después se construye."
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
  "p": "En una app, ¿qué es el lenguaje de programación?",
  "o": [
   "Un kit ya montado para no empezar de cero",
   "La base de datos donde se guardan los usuarios",
   "El servidor que publica la app en internet",
   "El idioma en el que está escrita la app"
  ],
  "c": 3,
  "e": "Un lenguaje es el idioma de la app. Un framework, como Next.js, es un kit ya montado para no empezar de cero."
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
  "p": "Una panadería sin web te pide la suya. Según la clase, ¿cuánto es realista cobrarle?",
  "o": [
   "Más de 1.000 dólares, porque es un trabajo profesional",
   "Entre 100 y 500 dólares, y usarla de enganche para otros servicios",
   "Nada: las webs se hacen siempre gratis",
   "5.000 dólares con el mantenimiento incluido"
  ],
  "c": 1,
  "e": "A un negocio pequeño no le cobras mil dólares por una web, pero sí cien, doscientos y hasta quinientos, y te sirve de enganche para venderle otros servicios."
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
