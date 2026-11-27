-- Exámenes de módulo (Fase 4, 27 nov; Jose: «que las preguntas tengan sentido»). Generado con
-- scripts/examenes-a-sql.mjs desde data/examenes (ahí está la clase de la que sale cada pregunta).

-- M02 · Examen de Claude Code
with m as (select id from public.modulos where codigo = 'M02'),
     nuevas as (select $json$[
 {
  "p": "Un cliente te pide su web y quieres que la IA cree y corrija los archivos en tu ordenador. ¿Qué usas?",
  "o": [
   "ChatGPT en el navegador, que es lo más usado",
   "Claude Code, la pestaña Code de la app de Claude",
   "Gemini en el móvil, para ir más rápido",
   "Una skill suelta, sin abrir Claude Code"
  ],
  "c": 1,
  "e": "Claude Code trabaja dentro de tu ordenador: crea archivos, los ejecuta, los corrige y programa. ChatGPT está pensado para un uso masivo; Claude Code, para construir webs, apps y automatizaciones."
 },
 {
  "p": "Estás empezando y todavía no ganas dinero con la IA. ¿Dónde te conviene usar Claude Code?",
  "o": [
   "En la terminal, dentro de Visual Studio Code",
   "En un editor JetBrains con varios plugins",
   "En la app de escritorio, en la pestaña Code",
   "Solo en el chat de la web, sin instalar nada"
  ],
  "c": 2,
  "e": "Si estás empezando, usa la app de escritorio y abre la pestaña Code. La terminal es nivel avanzado: no compensa hasta que hayas hecho tus primeras webs y automatizaciones y estés generando ingresos."
 },
 {
  "p": "Cada semana analizas la competencia de tus clientes pegando el mismo prompt largo. ¿Qué te conviene hacer?",
  "o": [
   "Guardarlo como una skill y activarla con «/»",
   "Escribirlo de nuevo cada vez, con más detalle",
   "Montar un sistema de varios agentes con director",
   "Pedírselo a otra IA para comparar resultados"
  ],
  "c": 0,
  "e": "Una skill es un super prompt guardado para repetirlo: se activa con «/» y sirve justo para tareas repetitivas como analizar la competencia. Los sistemas multiagente son el nivel 7, el más difícil, y no hacen falta para esto."
 },
 {
  "p": "Quieres que Claude cree por ti las automatizaciones directamente dentro de n8n. ¿Qué conectas?",
  "o": [
   "Un CLAUDE.md global con las reglas de n8n",
   "Una carpeta de referencias con capturas de n8n",
   "El comando /compact antes de cada automatización",
   "El MCP oficial de n8n, un conector pensado para IA"
  ],
  "c": 3,
  "e": "Un MCP es un conector pensado solo para IA. Con el MCP oficial de n8n, Claude crea las automatizaciones por ti. El CLAUDE.md guarda reglas, pero no conecta herramientas."
 },
 {
  "p": "Para empezar a ganar dinero con la IA, ¿qué niveles necesitas dominar de verdad?",
  "o": [
   "Del 1 al 4: prompt, contexto, skills y herramientas",
   "Solo el 7, el sistema multiagente con un director",
   "Del 5 al 7: motores, agentes en loop y multiagente",
   "Ninguno: basta con instalar muchas skills de golpe"
  ],
  "c": 0,
  "e": "Con los niveles 1 a 4 ya puedes ganar dinero. Los demás llegan cuando ya generas 5.000 o 10.000 al mes, y sin saltarte ninguno. Instalar muchas skills sin usarlas no ayuda: instala solo las que vayas a usar."
 },
 {
  "p": "Quieres que Claude te hable siempre en español y por tu nombre, en todos tus proyectos. ¿Dónde lo pones?",
  "o": [
   "En el CLAUDE.md del proyecto de cada cliente",
   "En el CLAUDE.md global, que vale para todo",
   "En el plan.md de la web que estés haciendo",
   "En un mensaje al empezar cada conversación"
  ],
  "c": 1,
  "e": "El CLAUDE.md global vale para todo tu Claude y lo lee siempre antes de empezar. El de cada proyecto se especializa en ese proyecto. Repetirlo en cada conversación es justo lo que el CLAUDE.md te ahorra."
 },
 {
  "p": "Llevas horas construyendo una app en el mismo chat y está lleno. ¿Qué es lo mejor?",
  "o": [
   "Seguir ahí: Claude lo resume solo y nunca falla",
   "Borrar el CLAUDE.md para que tenga más espacio",
   "Pedir un prompt de traspaso y seguir en un chat nuevo",
   "Empezar el proyecto de cero en otra carpeta nueva"
  ],
  "c": 2,
  "e": "Cuando un chat se llena, Claude Code lo resume solo y a veces lo resume mal. Por eso se trabaja con un chat para cada fase y, al cambiar de sesión, se pide un prompt de traspaso para pegarlo en un chat nuevo."
 },
 {
  "p": "Has terminado la fase 2 del plan de una app. ¿Qué haces antes de empezar la fase 3?",
  "o": [
   "Empezar ya la fase 3 para no perder el ritmo",
   "Hacer todas las fases y revisar solo al final",
   "Cambiar de modelo con /model para ir más rápido",
   "Pedir que revise la fase como un programador senior"
  ],
  "c": 3,
  "e": "Se trabaja una fase cada vez y, al terminar cada una, se pide una revisión como la de un programador senior antes de avanzar. La auditoría completa se deja para el final, pero no sustituye a las revisiones de cada fase."
 },
 {
  "p": "Vas a hacer la web de una panadería. ¿Cómo empiezas para que Claude no se invente cosas?",
  "o": [
   "Una carpeta solo para esa web con su material y referencias",
   "Todo en una misma carpeta junto a los demás clientes",
   "Directamente le pides la web en el chat, sin nada más",
   "Primero aprendes la terminal y los comandos avanzados"
  ],
  "c": 0,
  "e": "Una carpeta para cada web, con todo lo del cliente dentro y ordenado: referencias de diseño, branding y fotos. Luego la abres en Claude Code y le pides el CLAUDE.md y el plan.md haciéndote preguntas."
 },
 {
  "p": "Quieres que Claude abra la web que has hecho, haga clic y rellene formularios para probarla. ¿Qué instalas?",
  "o": [
   "La skill humanizer, que escribe sin sonar a IA",
   "El programa yt-dlp, para descargar los vídeos",
   "El MCP de Playwright, que maneja el navegador",
   "La skill last30days, para ver tendencias de un tema"
  ],
  "c": 2,
  "e": "Con el MCP de Playwright, Claude abre webs, hace clic, rellena formularios y prueba tus apps. Humanizer sirve para textos, yt-dlp para descargar vídeos y last30days para ver qué dice la gente de un tema."
 }
]$json$::jsonb as p),
     cambiado as (update public.tests t set preguntas = (select p from nuevas), titulo = 'Examen de Claude Code'
                  from m where t.modulo_id = m.id returning t.id)
insert into public.tests (modulo_id, titulo, preguntas, estado)
select m.id, 'Examen de Claude Code', (select p from nuevas), 'publicada' from m
where not exists (select 1 from cambiado);
