-- Exámenes de módulo (Fase 4, 27 nov; Jose: «que las preguntas tengan sentido»). Generado con
-- scripts/examenes-a-sql.mjs desde data/examenes (ahí está la clase de la que sale cada pregunta).

-- M03 · Examen de Director AI
with m as (select id from public.modulos where codigo = 'M03'),
     nuevas as (select $json$[
 {
  "p": "Si la IA ya busca la información, hace el plan y lo ejecuta, ¿qué función te queda a ti?",
  "o": [
   "Aprender toda la teoría y los tecnicismos",
   "Escribir tú el código que la IA no sabe hacer",
   "Coordinar, orquestar y dirigir a la IA",
   "Revisar solo la ortografía de lo que entrega"
  ],
  "c": 2,
  "e": "Un Director AI no compite con la IA en teoría ni en código: la dirige. La IA busca, planifica y ejecuta; a ti te queda la función más importante, coordinar, orquestar y dirigir para conseguir los resultados que buscas."
 },
 {
  "p": "Un proyecto con IA se te rompe a la mitad aunque usas un buen modelo. ¿Cuál es la causa más probable?",
  "o": [
   "Que el modelo no es lo bastante caro",
   "Que las instrucciones que le diste no eran buenas",
   "Que trabajaste demasiadas horas seguidas",
   "Que el ordenador no tiene suficiente memoria"
  ],
  "c": 1,
  "e": "La calidad de tus instrucciones es la calidad de la respuesta. Con buenas instrucciones la IA hace el trabajo sola; con malas, cualquier proyecto se rompe a la mitad. Por eso a veces se tarda más en configurar la IA que en construir."
 },
 {
  "p": "Quieres traer a Claude las publicaciones y comentarios de una cuenta de Instagram con ScrapeCreators. ¿Qué tipo de conector es?",
  "o": [
   "Una API, un conector que une aplicaciones",
   "Una skill, un super prompt que se guarda",
   "Un CLAUDE.md, el archivo de reglas global",
   "Un motor, una skill convertida en código"
  ],
  "c": 0,
  "e": "ScrapeCreators tiene una API: un conector que une aplicaciones entre sí y te devuelve publicaciones, comentarios y transcripciones. Un MCP también es un conector, pero especializado para inteligencias artificiales."
 },
 {
  "p": "Una skill tuya funciona muy bien y ahora la quieres usar dentro de una aplicación. ¿En qué la conviertes?",
  "o": [
   "En un prompt más largo que copias cada vez",
   "En una carpeta de referencias para el cliente",
   "En un comando /compact que la resume entera",
   "En un motor: sus instrucciones pasan a código"
  ],
  "c": 3,
  "e": "El motor es la evolución de una skill: las instrucciones dejan de ser texto que la IA interpreta y pasan a ser código, que es lo que se usa dentro de las aplicaciones."
 },
 {
  "p": "Le preguntas a Claude «¿cuál es el mejor branding para mi web?» y te da algo genérico. ¿Por qué pasa?",
  "o": [
   "Porque Claude no sabe nada de diseño web",
   "Porque contesta con lo que aprendió, que puede ser viejo o falso",
   "Porque la pregunta tenía faltas de ortografía",
   "Porque hace falta el plan más caro de Claude"
  ],
  "c": 1,
  "e": "La IA contesta con lo primero que aprendió, y ese dato puede estar viejo o ser falso. No se lo inventa a propósito: usa su memoria. Por eso un Director AI no le pide las cosas de memoria, le pide que las busque con datos reales."
 },
 {
  "p": "Has buscado información real del mercado. ¿En qué formato guardas el manual para que lo use la IA?",
  "o": [
   "En .md (Markdown), el formato pensado para las IA",
   "En una foto del texto, para que no se pueda cambiar",
   "En un audio de WhatsApp que luego se transcribe",
   "En un correo que te envías a ti mismo cada día"
  ],
  "c": 0,
  "e": "Los manuales se crean en .md, Markdown, el formato de texto pensado para las IA. También se puede pedir en .html para verlo de forma visual."
 },
 {
  "p": "¿Cuál es el orden correcto para entrenar a tu IA con datos reales?",
  "o": [
   "Crear la skill, probarla y después buscar los datos",
   "Pedir el resultado de memoria y corregirlo a mano",
   "Buscar, crear un manual, analizarlo y puntuarlo, y después la skill",
   "Copiar una skill de otro y usarla tal cual, sin revisar"
  ],
  "c": 2,
  "e": "El proceso es: buscas, creas un manual en .md, pides que lo analice y lo puntúe y, con ese manual, creas una skill para automatizar una tarea o un plan para hacer una aplicación."
 },
 {
  "p": "Estás empezando y necesitas datos reales para un manual. ¿Por dónde empiezas a buscar?",
  "o": [
   "Por NotebookLM, que es lo más avanzado",
   "Por Perplexity con varios documentos a la vez",
   "Por Exa y Context7 conectados por MCP",
   "Por Google: webs y foros de tu tema"
  ],
  "c": 3,
  "e": "Si estás empezando, busca en Google. Cuando avances, usa documentos de otros, como transcripciones de cursos y vídeos de YouTube, y en un nivel más avanzado, NotebookLM y Perplexity."
 },
 {
  "p": "¿Cómo se crearon las skills de YouTube que tienes en el programa?",
  "o": [
   "Con los vídeos de un experto, transcritos y hechos manual",
   "Pidiéndole a Claude que se las inventara de memoria",
   "Copiando los títulos de los vídeos más vistos",
   "Con una plantilla genérica igual para todos los temas"
  ],
  "c": 0,
  "e": "Se transcribieron todos los vídeos de un experto y se convirtieron en un manual; con ese manual se creó la skill. Es el mismo proceso de buscar datos reales en lugar de pedir las cosas de memoria."
 },
 {
  "p": "Necesitas que una tarea se haga sola, se revise, se puntúe y se mejore hasta quedar bien. ¿Qué nivel es?",
  "o": [
   "Nivel 1, un prompt escrito en el chat",
   "Nivel 6, un agente en loop que se automejora",
   "Nivel 2, un prompt con todo el contexto",
   "Nivel 3, una skill que se activa con «/»"
  ],
  "c": 1,
  "e": "El agente en loop es una skill con instrucciones y manual que se autopuntúa y se automejora hasta completar la tarea. Un prompt o una skill hacen la tarea una vez, pero no se revisan solos en bucle."
 }
]$json$::jsonb as p),
     cambiado as (update public.tests t set preguntas = (select p from nuevas), titulo = 'Examen de Director AI'
                  from m where t.modulo_id = m.id returning t.id)
insert into public.tests (modulo_id, titulo, preguntas, estado)
select m.id, 'Examen de Director AI', (select p from nuevas), 'publicada' from m
where not exists (select 1 from cambiado);
