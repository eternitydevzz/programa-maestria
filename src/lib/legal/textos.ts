// Textos legales PROVISIONALES de Claude para lanzar (Cristian, 1 nov). Los sustituyen los del abogado, que también pone
// la dirección. Los anclajes (#desistimiento, #cookies…) los enlazan la casilla del pago y el aviso de cookies.
export type Seccion = { id: string; h: string; p: string[] };
export type TextoLegal = { titulo: string; actualizado: string; aviso: string; secciones: Seccion[] };

const AVISO = "Texto provisional mientras nuestro abogado prepara el definitivo. Si tienes una duda, escríbenos a info@eternity.llc.";

export const TERMINOS: TextoLegal = {
  titulo: "Términos de uso",
  actualizado: "1 de noviembre de 2026",
  aviso: AVISO,
  secciones: [
    { id: "quienes", h: "Quiénes somos", p: [
      "Código Maestria es una plataforma de formación online de AdaptWaves LLC, sociedad de New Jersey (Estados Unidos) (en adelante, «nosotros»). Puedes escribirnos a info@eternity.llc.",
      "Al crear tu cuenta, entrar o pagar aceptas estos términos. Si no estás de acuerdo, no uses la plataforma.",
    ] },
    { id: "servicio", h: "Qué incluye", p: [
      "Clases en vídeo con su material (resúmenes, transcripciones, checklists, prompts, skills y archivos), el asistente Maestro, el Simulador de llamadas, directos, Sistemas, ranking, niveles y certificados, según tu plan.",
      "Los módulos se abren según tu plan y el calendario de la plataforma (algunos desde el primer día y otros uno por semana). Podemos mejorar, reordenar o actualizar el contenido.",
      "Te enseñamos un método. No prometemos ingresos ni resultados: dependen de tu trabajo, de tu mercado y de otros factores que no controlamos.",
    ] },
    { id: "cuenta", h: "Tu cuenta", p: [
      "La cuenta es personal: no la compartas ni cedas el acceso. Cuida tu contraseña y avísanos si alguien entra sin tu permiso.",
      "Tienes que ser mayor de edad y darnos datos reales. Podemos pausar o cerrar una cuenta que incumpla estos términos (por ejemplo, si comparte el acceso o descarga y reparte el contenido).",
    ] },
    { id: "planes", h: "Planes y pagos", p: [
      "Club Código Maestria: 47 US$ al mes o 470 US$ al año. Se renueva solo hasta que lo canceles; al cancelar conservas el acceso hasta el final del periodo pagado.",
      "Programa completo: 1.997 US$ en un pago o a plazos (2 × 1.020 US$ al mes, 3 × 700 US$ al mes, 4 × 510 US$ a la semana u 8 × 260 US$ a la semana). Da 6 meses de acceso desde el alta (a plazos, desde el primer pago).",
      "Los pagos los procesa Stripe en dólares estadounidenses (US$). No guardamos los datos de tu tarjeta.",
      "Si un pago falla te avisamos y, al día siguiente, el acceso queda pausado. Stripe reintenta el cobro unos días: si se paga, el acceso vuelve; si no, la suscripción se cancela. Tu progreso se guarda.",
      "Si tienes el programa completo, firmas un contrato al entrar: en lo que diga distinto de estos términos (prueba, cancelación, plazos y devoluciones), tu contrato firmado manda.",
    ] },
    { id: "reembolsos", h: "Reembolsos", p: [
      "Club: no hacemos reembolsos de los periodos ya pagados. Puedes cancelar cuando quieras y no se te volverá a cobrar.",
      "Programa completo: se aplica tu contrato. Tienes 14 días de prueba desde la activación para cancelar y recuperar todo lo pagado; después, si terminas antes de tiempo, se liquida la parte proporcional como dice el contrato.",
    ] },
    { id: "desistimiento", h: "Renuncia al derecho de desistimiento", p: [
      "La plataforma es contenido digital que se entrega al momento. Si vives en la Unión Europea u otro lugar con derecho de desistimiento, al pagar marcas una casilla en la que pides que el acceso empiece ya y aceptas que, por eso, pierdes ese derecho.",
      "Guardamos esa aceptación (fecha, plan elegido, versión del texto e IP) como prueba.",
    ] },
    { id: "uso", h: "Uso del contenido", p: [
      "El contenido es nuestro o tenemos permiso para usarlo. Te damos una licencia personal, no exclusiva e intransferible para verlo y aplicarlo en tu propio negocio mientras tengas acceso.",
      "No puedes copiar, descargar, revender, publicar ni compartir las clases ni el material, salvo lo que la plataforma te deja copiar para tu uso (prompts, skills, plantillas y repos de los Sistemas).",
      "Lo que tú creas (notas, entregables, preguntas) es tuyo. Nos das permiso para guardarlo y mostrarlo dentro de la plataforma para darte el servicio (por ejemplo, para revisar tus entregables).",
    ] },
    { id: "ia", h: "Herramientas con inteligencia artificial", p: [
      "Maestro y el Simulador usan inteligencia artificial. Sus respuestas pueden tener errores: revísalas antes de usarlas y no las tomes como asesoría legal, fiscal ni financiera.",
      "Tienen límites de uso al día según tu plan.",
    ] },
    { id: "conducta", h: "Normas de convivencia", p: [
      "En los directos, entregables y cualquier espacio compartido: trata bien a los demás, sin spam, sin contenido ilegal u ofensivo y sin datos personales de otras personas.",
    ] },
    { id: "responsabilidad", h: "Responsabilidad", p: [
      "Hacemos lo posible por que la plataforma funcione siempre, pero puede haber cortes o fallos. En la medida en que lo permita la ley, no respondemos de pérdidas indirectas ni de los resultados de tu negocio, y nuestra responsabilidad total no supera lo que nos hayas pagado en los últimos 12 meses.",
    ] },
    { id: "fin", h: "Fin del acceso", p: [
      "El acceso termina cuando acaba lo pagado, cuando cancelas el Club al final del periodo, a los 6 meses en el programa completo (salvo que renueves o pases al Club) o si cerramos tu cuenta por incumplir estos términos.",
    ] },
    { id: "cambios", h: "Cambios en estos términos", p: [
      "Podemos cambiar estos términos. Si el cambio es importante te avisaremos en la plataforma o por email antes de que se aplique.",
    ] },
    { id: "contacto", h: "Contacto", p: ["Para cualquier duda sobre estos términos: info@eternity.llc."] },
  ],
};

export const PRIVACIDAD: TextoLegal = {
  titulo: "Privacidad y cookies",
  actualizado: "1 de noviembre de 2026",
  aviso: AVISO,
  secciones: [
    { id: "responsable", h: "Quién trata tus datos", p: [
      "AdaptWaves LLC, sociedad de New Jersey (Estados Unidos), responsable de Código Maestria. Contacto: info@eternity.llc.",
    ] },
    { id: "datos", h: "Qué datos guardamos", p: [
      "Los que nos das: nombre, email, WhatsApp (si lo pones), foto de perfil, usuario de GitHub (si usas los Sistemas) y lo que escribes en la plataforma (notas, entregables, preguntas a Maestro y llamadas del Simulador).",
      "Los de tu inscripción: nombre completo, dirección, el DNI o pasaporte que pedimos para el contrato (solo lo ve el equipo, nunca otros alumnos), las respuestas del onboarding (las 10 preguntas del principio) y el contrato firmado (con la fecha, la IP y el navegador desde el que firmaste).",
      "Los que se generan al usarla: progreso, puntos, niveles, último acceso y zona horaria.",
      "Los del pago: plan, estado de la suscripción y la aceptación de la casilla del pago (con la IP). Los datos de la tarjeta los guarda Stripe, no nosotros.",
    ] },
    { id: "para-que", h: "Para qué los usamos", p: [
      "Para darte el servicio que contrataste (crear tu cuenta, abrirte las clases, guardar tu progreso, revisar tus entregables y emitir tus certificados).",
      "Para cobrar y gestionar tu plan.",
      "Para escribirte sobre tu cuenta: contraseña, pagos, módulos nuevos, directos y avisos de fin de acceso. Puedes desactivar los avisos que no son imprescindibles en tu perfil.",
      "Para la seguridad de la plataforma (límites de intentos y registro de accesos).",
      "Base legal: el contrato contigo, nuestro interés legítimo en proteger y mejorar la plataforma y, cuando haga falta, tu consentimiento.",
    ] },
    { id: "encargados", h: "Con quién los compartimos", p: [
      "Solo con los servicios que necesitamos para funcionar, que los tratan por encargo nuestro: Supabase (base de datos y acceso), Vercel (alojamiento), Stripe (pagos), Resend (emails), Bunny (vídeos), Anthropic (las respuestas con IA de Maestro y del Simulador), GoHighLevel (gestión de alumnos), Google (calendario y salas de los directos) y GitHub (acceso a los repos de los Sistemas).",
      "Varios están en Estados Unidos, así que tus datos pueden salir de tu país. Lo hacemos con las garantías que ofrecen esos servicios (por ejemplo, cláusulas contractuales tipo).",
      "No vendemos tus datos ni los usamos para publicidad.",
    ] },
    { id: "conservacion", h: "Cuánto tiempo los guardamos", p: [
      "Mientras tengas cuenta. Si pides que la borremos, borramos tus datos salvo los que la ley nos obliga a guardar (por ejemplo, los de facturación).",
    ] },
    { id: "derechos", h: "Tus derechos", p: [
      "Puedes ver, corregir, descargar y pedir que borremos tus datos, oponerte a un uso o pedir que lo limitemos. Desde tu perfil puedes descargar tus datos y pedir el borrado; para lo demás, escríbenos a info@eternity.llc.",
      "Si crees que no hemos tratado bien tus datos, puedes reclamar ante la autoridad de protección de datos de tu país.",
    ] },
    { id: "cookies", h: "Cookies", p: [
      "Solo usamos cookies técnicas: las necesarias para mantener tu sesión abierta y proteger la plataforma. No usamos cookies de publicidad ni de analítica.",
      "También guardamos en tu navegador (almacenamiento local) algunas preferencias: el tema claro u oscuro, el menú plegado, los avisos que ya cerraste y los pasos que marcaste.",
      "El reproductor de vídeo y la agenda de llamadas son de otros servicios (Bunny y GoHighLevel) y pueden usar su propio almacenamiento técnico para funcionar.",
      "Puedes borrar las cookies desde tu navegador, pero entonces se cerrará tu sesión.",
    ] },
    { id: "menores", h: "Menores", p: ["La plataforma es solo para mayores de edad."] },
    { id: "cambios", h: "Cambios", p: ["Si cambiamos esta política de forma importante, te avisaremos en la plataforma o por email."] },
  ],
};
