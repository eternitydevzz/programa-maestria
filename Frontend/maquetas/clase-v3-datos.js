// Datos REALES de producción (solo lectura, 28 nov): módulo M02 «Claude Code», sus 10 clases publicadas y el contenido de
// la clase 04. Generado con un script desde la base (no a mano). Lo único de ejemplo: hechas = 01, 02 y 03 (el avance del alumno).
window.CLASE = {
 "modulo": {
  "codigo": "M02",
  "titulo": "Claude Code",
  "portada": "https://kjnyvoxiqvyayxxjimru.supabase.co/storage/v1/object/public/portadas/modulos/57599953-09bf-497e-94bb-15bd1adbc5cf-1793617487447.webp",
  "seccion": "Clases"
 },
 "clases": [
  {
   "num": "01",
   "titulo": "¿Qué IA debo usar? Claude Code",
   "min": 1,
   "activo": "Saber por qué te vas a centrar en una sola IA: Claude Code"
  },
  {
   "num": "02",
   "titulo": "Qué es Claude Code y en qué se diferencia de ChatGPT",
   "min": 7,
   "activo": "Entender qué es Claude Code y cómo se ve por dentro"
  },
  {
   "num": "03",
   "titulo": "Instalar Claude Code: app, editor o terminal",
   "min": 10,
   "activo": "Claude Code instalado y tu primera carpeta de proyecto abierta"
  },
  {
   "num": "04",
   "titulo": "Lo más importante de la IA: los 7 niveles",
   "min": 14,
   "activo": "Saber en qué nivel estás y qué instrucciones darle a la IA en cada uno"
  },
  {
   "num": "05",
   "titulo": "CLAUDE.md: configura Claude una vez",
   "min": 5,
   "activo": "Tu CLAUDE.md global configurado con tu nombre y tus reglas"
  },
  {
   "num": "06",
   "titulo": "Un chat para cada fase: cómo hacer un buen plan",
   "min": 13,
   "activo": "Un plan.md hecho en 4 chats: borrador, pulido, revisado y en marcha"
  },
  {
   "num": "07",
   "titulo": "Ordena tu carpeta · nivel básico (webs)",
   "min": 13,
   "activo": "La carpeta de tu web ordenada, con referencias, CLAUDE.md y plan.md"
  },
  {
   "num": "08",
   "titulo": "Ordena tu carpeta · nivel avanzado (apps)",
   "min": 9,
   "activo": "La estructura mínima de carpeta para crear aplicaciones sin que la IA alucine"
  },
  {
   "num": "09",
   "titulo": "Los mejores comandos",
   "min": 3,
   "activo": "Los comandos básicos de Claude Code y cuándo usar cada uno"
  },
  {
   "num": "10",
   "titulo": "Las mejores skills, MCPs y herramientas",
   "min": 19,
   "activo": "Tus primeras 2 o 3 skills y MCPs instalados, solo los que vas a usar"
  }
 ],
 "actual": "04",
 "hechas": [
  "01",
  "02",
  "03"
 ],
 "contenido": {
  "resumen": "La calidad de tus instrucciones decide la calidad de las respuestas. Hay 7 niveles y conviene ir en orden.\n\n1. Prompt: una instrucción en el chat. 2. Prompt + contexto: le das todos los detalles y tus archivos (por ejemplo, la marca y las fotos del cliente). 3. Skill: un super prompt que se guarda para repetirlo; se activa con «/» y sirve para tareas repetitivas (analizar la competencia, crear webs…). Instala solo las skills que vayas a usar. 4. Herramientas: conectas Claude con otras apps. Una API es un conector entre aplicaciones (por ejemplo, ScrapeCreators te da publicaciones, comentarios y transcripciones de Instagram); un MCP es un conector pensado solo para IA (por ejemplo, el MCP oficial de n8n, con el que Claude crea las automatizaciones por ti, o el de Higgsfield para vídeos). 5. Motor: la evolución de una skill, pasada a código; se usa en aplicaciones. 6. Agente en loop: una skill con instrucciones y manual que se autopuntúa y se automejora hasta completar la tarea. 7. Sistema multiagente: varios agentes coordinados por un director; el más difícil.\n\nPara ganar dinero no necesitas todo: con los niveles 1 a 4 ya puedes. Los demás, cuando ya estés generando 5.000 o 10.000 al mes. No te saltes ningún nivel.",
  "checklist": [
   "Nivel 1 · Prompt: pide algo concreto en el chat.",
   "Nivel 2 · Prompt + contexto: añade los detalles y tus archivos.",
   "Nivel 3 · Skill: guarda como skill lo que repites a menudo.",
   "Nivel 4 · Herramientas: conecta Claude con otras apps por API o MCP.",
   "Nivel 5 · Motor: pasa una skill a código cuando hagas aplicaciones.",
   "Nivel 6 · Agente en loop: se puntúa y mejora hasta acabar.",
   "Nivel 7 · Multiagente: varios agentes con un director.",
   "Empieza por los niveles 1 a 4: con eso ya ganas dinero."
  ],
  "prompts": [
   {
    "texto": "Ayúdame a escribir un buen prompt. Mi objetivo es: [lo que quieres conseguir]. Antes de escribirlo, hazme las preguntas que necesites sobre para quién es, qué contexto o archivos tengo, cómo tiene que ser el resultado (formato, tono y largo) y qué no quiero. Después escríbeme el prompt final, listo para copiar, con el objetivo, el contexto, los pasos, el formato de la respuesta y cómo comprobar que está bien.",
    "titulo": "Creador de prompts (niveles 1 y 2)"
   },
   {
    "texto": "/plugin marketplace add eternitydevzz/kit-creador-maestria\n/plugin install kit-creador-maestria@kit-creador-maestria",
    "titulo": "Instalar el Kit Creador Maestria (nivel 3)"
   },
   {
    "texto": "Crea una skill para [la tarea que repites].",
    "titulo": "Crear tu primera skill"
   }
  ],
  "tu_tarea": "Elige una tarea que repites cada semana. Hazla primero con un prompt (nivel 1), después con prompt + contexto y tus archivos (nivel 2), y compara los resultados. Si te sirve, conviértela en una skill (nivel 3) con el creador de skills.",
  "diagrama": {
   "nodos": [
    {
     "id": "n1",
     "tipo": "inicio",
     "titulo": "1 · Prompt",
     "detalle": "Le pides algo en el chat."
    },
    {
     "id": "n2",
     "tipo": "paso",
     "titulo": "2 · Prompt + contexto",
     "detalle": "Con tus archivos y detalles."
    },
    {
     "id": "n3",
     "tipo": "paso",
     "titulo": "3 · Skill",
     "detalle": "Super prompt guardado para repetir."
    },
    {
     "id": "n4",
     "tipo": "paso",
     "titulo": "4 · Herramientas",
     "detalle": "API o MCP: Claude conectado a otras apps."
    },
    {
     "id": "n5",
     "tipo": "paso",
     "titulo": "5 · Motor",
     "detalle": "La skill pasada a código."
    },
    {
     "id": "n6",
     "tipo": "paso",
     "titulo": "6 · Agente en loop",
     "detalle": "Se autopuntúa y se automejora."
    },
    {
     "id": "n7",
     "tipo": "fin",
     "titulo": "7 · Multiagente",
     "detalle": "Varios agentes y un director."
    }
   ],
   "flechas": [
    {
     "a": "n2",
     "de": "n1"
    },
    {
     "a": "n3",
     "de": "n2"
    },
    {
     "a": "n4",
     "de": "n3"
    },
    {
     "a": "n5",
     "de": "n4"
    },
    {
     "a": "n6",
     "de": "n5"
    },
    {
     "a": "n7",
     "de": "n6"
    }
   ]
  },
  "transcripcion": "Para mí esto es lo más importante de la inteligencia artificial, la escalera de los siete niveles, cuál debes utilizar, cuándo debo usarlo y es que al final la calidad de tus instrucciones va a dictaminar la calidad de tus respuestas y dependiendo el nivel en el que te encuentras debes darle unas instrucciones o debes darle otras instrucciones. ¿Por qué? Porque para empezar lo primero que tienes que hacer pues al final cuando estás empezando vas a empezar prompts, el nivel 1, vamos a ir en orden. ¿Cuál es el nivel 1? El nivel 1 es un prompt. ¿Qué es un prompt? Un prompt es una instrucción que le pides en el chat normal que le vas a pedir aquí. Por ejemplo, \"Hola quiero que me ayudes a crear un guión\" por ejemplo, eso sería un prompt. Ahora hay diferentes niveles de prompts, nosotros te vamos a dejar aquí en la parte de abajo cómo construir un prompt, ¿vale? Te vamos a dar la estructura y te vamos a dar el copia y pega para que tú puedas construir cualquier tipo de prompt, ¿vale? Además de eso, pues bueno, sí, ya está, ese sería el nivel 1. El nivel 2 es prompt más contexto. ¿Qué significa esto? Esto significa cuando tú le das, por ejemplo, el desarrollo completo de una tarea. Por ejemplo, mira que estoy preparando una página web para un cliente, el cliente es muy detallista, le gustan las cosas lujosas, el color de su marca es azul, eso es el contexto, los detalles para poder…",
  "transcripcionTotal": 12436
 }
};
