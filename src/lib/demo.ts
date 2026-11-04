// DATOS DE DEMO para el webinar (pedido de Jose): alumnos, publicaciones y directos inventados.
// En el original la comunidad y los directos están vacíos. Borrar o sustituir cuando haya datos reales.

export type Categoria = "Anuncios" | "Entregables" | "Preguntas" | "Victorias" | "General";
export const CATEGORIAS: Categoria[] = ["Anuncios", "Entregables", "Preguntas", "Victorias", "General"];

export type Autor = { nombre: string; iniciales: string; nivel: number; color: string; rol?: string; foto?: string | null };
export type Publicacion = {
  id: string;
  autor: Autor;
  hace: string;
  categoria: Categoria;
  titulo: string;
  texto: string;
  clase?: { href: string; etiqueta: string };
  likes: number;
  comentarios: number;
  fijada?: boolean;
  quienesComentan: Autor[];
};

const A = {
  equipo: { nombre: "Equipo Maestria", iniciales: "CM", nivel: 9, color: "#0070f8", rol: "Admin" },
  valentina: { nombre: "Valentina Ríos", iniciales: "VR", nivel: 6, color: "#ff5fa2" },
  diego: { nombre: "Diego Fernández", iniciales: "DF", nivel: 4, color: "#20c997" },
  laura: { nombre: "Laura Méndez", iniciales: "LM", nivel: 5, color: "#a46bff" },
  martin: { nombre: "Martín Sosa", iniciales: "MS", nivel: 2, color: "#ff9a3c" },
  camila: { nombre: "Camila Herrera", iniciales: "CH", nivel: 7, color: "#1aa0ff" },
  andres: { nombre: "Andrés Gutiérrez", iniciales: "AG", nivel: 3, color: "#6366f1" },
  sofia: { nombre: "Sofía Navarro", iniciales: "SN", nivel: 1, color: "#e35d12" },
} satisfies Record<string, Autor>;

export const PUBLICACIONES: Publicacion[] = [
  {
    id: "p1",
    autor: A.equipo,
    hace: "hace 3 h",
    categoria: "Anuncios",
    fijada: true,
    titulo: "Esta semana: directo especial de cierre de ventas",
    texto:
      "El viernes a las 7 pm hacemos preguntas y respuestas con casos reales de alumnos. Trae tu duda concreta (con números) y la resolvemos en vivo. Si todavía no hiciste tu entregable de M04, este es el momento.",
    likes: 19,
    comentarios: 6,
    quienesComentan: [A.camila, A.diego, A.laura],
  },
  {
    id: "p2",
    autor: A.valentina,
    hace: "hace 1 h",
    categoria: "Victorias",
    titulo: "¡Primer cliente cerrado! 💸 $1.200 por un agente de WhatsApp",
    texto:
      "Seguí el guion de M16 al pie de la letra. El diagnóstico de M04 fue lo que cambió todo: le mostré dónde perdía las ventas antes de hablar de precio. Gracias equipo, ahora a por el segundo.",
    clase: { href: "/classroom/m16", etiqueta: "M16 · Ventas y Cierre Maestria" },
    likes: 24,
    comentarios: 9,
    quienesComentan: [A.equipo, A.martin, A.sofia],
  },
  {
    id: "p3",
    autor: A.diego,
    hace: "hace 2 h",
    categoria: "Preguntas",
    titulo: "¿Make o n8n para un cliente que está empezando?",
    texto:
      "Tengo una clínica dental que quiere automatizar recordatorios y seguimiento. Volumen bajo (unos 300 pacientes al mes). ¿Arranco con Make por velocidad o directamente n8n para no migrar después?",
    clase: { href: "/classroom/m09", etiqueta: "M09 · Automatizaciones en Make" },
    likes: 5,
    comentarios: 4,
    quienesComentan: [A.camila, A.equipo],
  },
  {
    id: "p4",
    autor: A.laura,
    hace: "hace 5 h",
    categoria: "Entregables",
    titulo: "Entregable M06: CRM completo en GoHighLevel para una inmobiliaria",
    texto:
      "Pipeline de 6 etapas, formulario conectado y automatización de bienvenida por WhatsApp y email. Dejo el link del snapshot por si a alguien le sirve de base. Cualquier feedback es bienvenido 🙌",
    clase: { href: "/classroom/m06", etiqueta: "M06 · Infraestructura comercial con GoHighLevel" },
    likes: 11,
    comentarios: 3,
    quienesComentan: [A.equipo, A.andres],
  },
  {
    id: "p5",
    autor: A.martin,
    hace: "hace 8 h",
    categoria: "General",
    titulo: "Empecé hoy. Vengo de cero total 👋",
    texto:
      "Soy de Rosario, trabajo en logística y quiero cambiar de rubro este año. Ya vi las dos primeras clases de M01 y firmé el compromiso del workbook. ¿Algún consejo para no atrasarme con el ritmo semanal?",
    clase: { href: "/classroom/m01", etiqueta: "M01 · Primeros Pasos en Maestria" },
    likes: 16,
    comentarios: 7,
    quienesComentan: [A.valentina, A.sofia, A.equipo],
  },
  {
    id: "p6",
    autor: A.camila,
    hace: "ayer",
    categoria: "Victorias",
    titulo: "3 agencias de marketing usando mi agente de ventas 🚀",
    texto:
      "Monté el agente conversacional de M11 como producto y lo estoy revendiendo a agencias con marca blanca. Ya son $2.400 al mes recurrentes. Lo más valioso fue el módulo de agentes y el directo de los miércoles.",
    clase: { href: "/classroom/m11", etiqueta: "M11 · Agentes de Venta Conversacionales" },
    likes: 31,
    comentarios: 11,
    quienesComentan: [A.laura, A.diego, A.equipo],
  },
  {
    id: "p7",
    autor: A.andres,
    hace: "ayer",
    categoria: "Preguntas",
    titulo: "Claude Code me da error al instalar Web Creator 360",
    texto:
      "En el paso 4 (probarlo en tu computadora) me sale un error con la versión de Node. Tengo la 18. ¿Tengo que actualizar sí o sí a la 20?",
    clase: { href: "/sistemas/web-creator-360", etiqueta: "Sistema · Web Creator 360" },
    likes: 3,
    comentarios: 2,
    quienesComentan: [A.equipo],
  },
  {
    id: "p8",
    autor: A.sofia,
    hace: "hace 2 días",
    categoria: "Entregables",
    titulo: "Mi primer GPT de ventas para una tienda de ropa",
    texto:
      "Le cargué el catálogo, las políticas de cambio y el tono de la marca. Responde dudas de tallas y recomienda combinaciones. Ahora quiero conectarlo a Instagram, ¿en qué módulo se ve?",
    clase: { href: "/classroom/m05", etiqueta: "M05 · Asistentes GPT para ventas" },
    likes: 8,
    comentarios: 3,
    quienesComentan: [A.camila, A.equipo],
  },
];

export const MIEMBROS = { total: 74, enLinea: 21, admins: 4 };

export const LIDERES: { autor: Autor; puntos: number }[] = [
  { autor: A.camila, puntos: 412 },
  { autor: A.valentina, puntos: 368 },
  { autor: A.laura, puntos: 291 },
  { autor: A.diego, puntos: 187 },
  { autor: A.andres, puntos: 134 },
];

// Directos semanales: lunes, miércoles y viernes a las 7 pm (pedido de Jose)
export type Directo = { dia: number; titulo: string; tema: string; descripcion: string; color: string };
export const DIRECTOS: Directo[] = [
  {
    dia: 1,
    titulo: "Consigue más clientes",
    tema: "Captación",
    descripcion: "Prospección, ofertas y mensajes que abren conversaciones. Revisamos en vivo los embudos y guiones de los alumnos.",
    color: "32, 201, 151",
  },
  {
    dia: 3,
    titulo: "Sesión técnica",
    tema: "Técnica",
    descripcion: "Automatizaciones, agentes, n8n, Claude Code y sistemas. Construimos en directo y resolvemos bloqueos técnicos.",
    color: "0, 112, 248",
  },
  {
    dia: 5,
    titulo: "Preguntas y respuestas",
    tema: "Q&A",
    descripcion: "Trae tu duda concreta y la resolvemos en vivo: ventas, técnica, precios o mentalidad.",
    color: "164, 107, 255",
  },
];
export const HORA_DIRECTO = 19; // 7 pm
