-- Exámenes de módulo (Fase 4, 27 nov; Jose: «que las preguntas tengan sentido»). Generado con
-- scripts/examenes-a-sql.mjs desde data/examenes (ahí está la clase de la que sale cada pregunta).

-- M05 · Examen de Creación de contenido con IA
with m as (select id from public.modulos where codigo = 'M05'),
     nuevas as (select $json$[
 {
  "p": "¿Qué puedes hacer tú solo con lo que aprendes en este módulo?",
  "o": [
   "Un vídeo completo, del guion a la publicación, sin grabarte cada vez",
   "Solo subtítulos para los vídeos que ya tengas grabados",
   "Solo contratar a un editor más barato para tus vídeos",
   "Solo programar publicaciones que haga otra persona"
  ],
  "c": 0,
  "e": "Hoy puedes crear un vídeo completo (guion, imagen, voz y publicación) tú solo, en menos de 30 minutos y sin grabarte cada vez: editar vídeos, sacar guiones, hacer carruseles, crear tu clon y publicar en automático."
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
  "p": "Ya has conectado la API de Zernio. ¿Cómo programas a partir de ahí tu contenido?",
  "o": [
   "Entrando cada día en Zernio y subiéndolo a mano",
   "Pidiéndoselo a Claude, que lo hace por ti",
   "Copiando cada publicación en otra herramienta",
   "Volviendo a conectar la API antes de cada vídeo"
  ],
  "c": 1,
  "e": "La API se conecta una vez y desde ahí todo se lo pides a Claude: programar, ver el calendario y responder mensajes."
 }
]$json$::jsonb as p),
     cambiado as (update public.tests t set preguntas = (select p from nuevas), titulo = 'Examen de Creación de contenido con IA'
                  from m where t.modulo_id = m.id returning t.id)
insert into public.tests (modulo_id, titulo, preguntas, estado)
select m.id, 'Examen de Creación de contenido con IA', (select p from nuevas), 'publicada' from m
where not exists (select 1 from cambiado);
