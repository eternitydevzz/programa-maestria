// Ficha de cada guía rápida y cada post de la Biblioteca, igual que la original (Biblioteca de recursos/web/guia.js y
// logos.js; Cristian, 3 nov). Aquí lo que no pinta nada, para probarlo con Vitest; lo que se ve, en GuiaOriginal.tsx.
import { trozosHtml, type Trozo } from "./biblioteca";

// Logos de las herramientas (logos.js de la original; archivos en public/logos/). Simple Icons (CC0) y Lobe
// Icons (MIT). f: una sola tinta pintada con c · img: ya a color · letra: sin logo libre. «Claude Code» antes que «Claude».
export type Logo = { n: string; f?: string; img?: string; letra?: string; c?: string; re?: string };
export const LOGOS: Logo[] = [
  { n: "Claude Code", f: "claude", c: "#D97757" }, { n: "Claude", f: "claude", c: "#D97757" },
  { n: "ChatGPT", f: "lb-openai", c: "#000000", re: "\\bChatGPT\\b|\\bOpenAI\\b" }, { n: "Codex", img: "lb-codex-color" },
  { n: "Gemini", f: "googlegemini", c: "#8E75B2" }, { n: "Google Drive", f: "googledrive", c: "#4285F4", re: "\\bDrive\\b" },
  { n: "Google Sheets", f: "googlesheets", c: "#34A853", re: "\\bSheets\\b" }, { n: "Google Docs", f: "googledocs", c: "#4285F4" },
  { n: "Gmail", f: "gmail", c: "#EA4335" }, { n: "NotebookLM", f: "notebooklm", c: "#000000" }, { n: "Google", f: "google", c: "#4285F4" },
  { n: "Instagram", f: "instagram", c: "#FF0069" }, { n: "Meta", f: "meta", c: "#0467DF" }, { n: "Facebook", f: "facebook", c: "#0866FF" },
  { n: "WhatsApp", f: "whatsapp", c: "#25D366" }, { n: "TikTok", f: "tiktok", c: "#000000" }, { n: "YouTube", f: "youtube", c: "#FF0000" },
  { n: "LinkedIn", letra: "in", c: "#0A66C2" }, { n: "Threads", f: "threads", c: "#000000" }, { n: "Pinterest", f: "pinterest", c: "#BD081C" },
  { n: "Reddit", f: "reddit", c: "#FF4500" }, { n: "Discord", f: "discord", c: "#5865F2" }, { n: "Telegram", f: "telegram", c: "#26A5E4" },
  { n: "Spotify", f: "spotify", c: "#1ED760" }, { n: "Perplexity", f: "perplexity", c: "#1FB8CD" }, { n: "Grok", f: "lb-grok", c: "#000000" },
  { n: "DeepSeek", f: "deepseek", c: "#5786FE" }, { n: "Kimi", img: "lb-kimi-color" }, { n: "Qwen", img: "lb-qwen-color" },
  { n: "Ollama", f: "ollama", c: "#000000" }, { n: "Copilot", f: "githubcopilot", c: "#000000" }, { n: "n8n", f: "n8n", c: "#EA4B71" },
  { n: "Make", f: "make", c: "#6D00CC" }, { n: "Zapier", f: "zapier", c: "#FF4F00" }, { n: "Supabase", f: "supabase", c: "#3FCF8E" },
  { n: "GitHub", f: "github", c: "#181717", re: "\\bGitHub\\b|github\\.com" }, { n: "Cursor", f: "cursor", c: "#000000" },
  { n: "Vercel", f: "vercel", c: "#000000" }, { n: "Netlify", f: "netlify", c: "#00C7B7" }, { n: "Replit", f: "replit", c: "#F26207" },
  { n: "Lovable", img: "lb-lovable-color" }, { n: "Node.js", f: "nodedotjs", c: "#5FA04E", re: "\\bNode(\\.js)?\\b" },
  { n: "Python", f: "python", c: "#3776AB" }, { n: "Chrome", f: "googlechrome", c: "#4285F4" }, { n: "Apple", f: "apple", c: "#000000" },
  { n: "Notion", f: "notion", c: "#000000" }, { n: "Obsidian", f: "obsidian", c: "#7C3AED" }, { n: "Airtable", f: "airtable", c: "#18BFFF" },
  { n: "Figma", f: "figma", c: "#F24E1E" }, { n: "Shopify", f: "shopify", c: "#7AB55C" }, { n: "ElevenLabs", f: "elevenlabs", c: "#000000" },
  { n: "Suno", f: "suno", c: "#000000" }, { n: "Midjourney", f: "lb-midjourney", c: "#000000" }, { n: "Ideogram", f: "lb-ideogram", c: "#000000" },
  { n: "Krea", f: "lb-krea", c: "#000000" }, { n: "Runway", f: "lb-runway", c: "#000000" }, { n: "Kling", img: "lb-kling-color" },
  { n: "Nano Banana", img: "lb-nanobanana-color" }, { n: "CapCut", f: "lb-capcut", c: "#000000" }, { n: "Manus", f: "lb-manus", c: "#000000" },
  { n: "Excel", letra: "X", c: "#217346" }, { n: "Word", letra: "W", c: "#2B579A" }, { n: "PowerPoint", letra: "P", c: "#B7472A" },
  { n: "Outlook", letra: "O", c: "#0078D4" }, { n: "Teams", letra: "T", c: "#6264A7" }, { n: "Slack", letra: "S", c: "#4A154B" },
  { n: "Canva", letra: "C", c: "#00C4CC" }, { n: "Playwright", letra: "P", c: "#2EAD33" }, { n: "Higgsfield", letra: "H", c: "#0070f8" },
  { n: "HeyGen", letra: "H", c: "#0070f8" }, { n: "Apify", letra: "A", c: "#0070f8" }, { n: "Gamma", letra: "G", c: "#0070f8" },
  { n: "ManyChat", letra: "M", c: "#0070f8" }, { n: "Firecrawl", letra: "F", c: "#0070f8" },
];

// Herramientas que nombra una guía, de la que más sale a la que menos (máximo 4, sin repetir logo). Como logosDe() de la
// original, que cuenta sobre JSON.stringify(guía)
export function logosDe(guia: unknown): Logo[] {
  const texto = JSON.stringify(guia);
  const cuenta = (re: RegExp) => (texto.match(re) ?? []).length;
  const vistos = new Set<string>();
  return LOGOS.map((l) => {
    let veces = cuenta(new RegExp(l.re ?? `\\b${l.n.replace(/ /g, "\\s").replace(/\./g, "\\.")}\\b`, "g"));
    if (l.n === "Claude") veces -= cuenta(/\bClaude Code\b/g);
    if (l.n === "Google") veces -= cuenta(/\bGoogle (Drive|Docs|Sheets)\b/g);
    return { l, veces };
  }).filter(({ l, veces }) => {
    const clave = l.f ?? l.img ?? l.n;
    if (veces <= 0 || vistos.has(clave)) return false;
    vistos.add(clave);
    return true;
  }).sort((a, b) => b.veces - a.veces).slice(0, 4).map((x) => x.l);
}

export type Seccion = { h: string; p?: string[]; lista?: string[]; pasos?: string[]; aviso?: string; prompts?: { t: string; c: string }[] };
export type IconoGuia = "check" | "ojo" | "prompt" | "reloj" | "instalar" | "escalera" | "lista" | "libro" | "duda" | "info" | "persona"
  | "caja" | "dinero" | "enlace" | "no" | "rayo" | "ruta" | "flecha";

// Tipo de cada parte, para su icono y su etiqueta
export function tipoParte(s: Seccion): [IconoGuia, string] {
  if (/inst[aá]l/i.test(s.h)) return ["instalar", "Instalar"];
  if (s.pasos) return ["escalera", "Paso a paso"];
  if (s.prompts && !s.lista) return ["prompt", "Prompts"];
  if (s.lista) return ["lista", "Lo clave"];
  return ["libro", "Contexto"];
}

// Icono de cada fila de la ficha según su nombre
export function iconoFicha(k: string): IconoGuia {
  const t = k.toLowerCase();
  if (/qué es|que es/.test(t)) return "info";
  if (/quién|quien/.test(t)) return "persona";
  if (/necesit/.test(t)) return "caja";
  if (/tiempo|dura/.test(t)) return "reloj";
  if (/cuesta|precio|consumo|pagar|cobrar|incluido/.test(t)) return "dinero";
  if (/repo|enlace|web|dirección/.test(t)) return "enlace";
  if (/comando|incluye|cómo pedir/.test(t)) return "prompt";
  if (/no hace|cuándo no|qué no borrar/.test(t)) return "no";
  if (/^ojo|norma|señal/.test(t)) return "ojo";
  if (/empezar|después|cuándo|cada cuánto/.test(t)) return "flecha";
  if (/dónde/.test(t)) return "ruta";
  return "rayo";
}

export const dosCifras = (n: number) => `${n < 10 ? "0" : ""}${n}`;

// Texto de la guía en trozos: <b> y <a> seguros (trozosHtml), «github.com/usuario/repo» suelto como enlace y comandos
// sueltos como /yt-script en pastilla (adornar() de la original, sin innerHTML)
export type TrozoGuia = Trozo | { tipo: "cmd"; texto: string };
export function adornar(html: string): TrozoGuia[] {
  const out: TrozoGuia[] = [];
  for (const t of trozosHtml(html)) {
    if (t.tipo !== "texto") { out.push(t); continue; }
    const re = /(^|[\s(«])((?:https?:\/\/)?(?:www\.)?github\.com\/[\w.-]+\/[\w.-]+)|(^|[\s(«])(\/[a-z][a-z0-9-]{1,30})(?=[\s,.;:)»]|$)/g;
    let ultimo = 0;
    for (const m of t.texto.matchAll(re)) {
      const antes = m[1] ?? m[3] ?? "";
      const inicio = m.index! + antes.length;
      if (inicio > ultimo) out.push({ tipo: "texto", texto: t.texto.slice(ultimo, inicio) });
      if (m[2]) out.push({ tipo: "a", texto: m[2].replace(/^https?:\/\//, ""), href: m[2].startsWith("http") ? m[2].replace(/^http:/, "https:") : `https://${m[2]}` });
      else out.push({ tipo: "cmd", texto: m[4] });
      ultimo = m.index! + m[0].length;
    }
    if (ultimo < t.texto.length) out.push({ tipo: "texto", texto: t.texto.slice(ultimo) });
  }
  return out;
}

// En los prompts, lo que hay que cambiar ([NICHO], [PEGA AQUÍ EL LINK]…) va en una pastilla amarilla
export function huecos(texto: string): { hueco: boolean; texto: string }[] {
  return texto.split(/(\[[^\]\n]{2,60}\])/g).filter(Boolean).map((t) => ({ hueco: /^\[[^\]\n]{2,60}\]$/.test(t), texto: t }));
}

// «/yt-script: de una idea…» → título en negrita y texto debajo (con la primera letra en mayúscula)
export function partirTarjeta(x: string): { titulo: string | null; texto: string } {
  const m = x.match(/^([^:]{2,42}):\s+([\s\S]+)$/);
  return m ? { titulo: m[1], texto: m[2].charAt(0).toUpperCase() + m[2].slice(1) } : { titulo: null, texto: x };
}

// Atajos «Ir directo a» e índice «En esta guía»: ficha, usos, cada parte y preguntas
export function atajosDe(g: { ficha: unknown; usos: unknown; secciones: Seccion[]; faq: unknown[] }): [string, string][] {
  const a: [string, string][] = [];
  if (g.ficha) a.push(["ficha", "Ficha"]);
  if (g.usos) a.push(["usos", "Para qué sirve"]);
  g.secciones.forEach((s, i) => a.push([`parte-${i + 1}`, s.h]));
  if (g.faq.length) a.push(["preguntas", "Preguntas"]);
  return a;
}

// Si la guía está en una ruta de aprendizaje: el siguiente paso (o el final de la ruta). Cada paso es el slug de una guía
// o una página suelta {t, url} de la original (en academy, a la Biblioteca)
export type RutaGuia = { titulo: string; color: string | null; pasos: (string | { t: string; url?: string })[] };
export type SiguientePaso = { ruta: string; color: string; paso: number; total: number; fin: boolean; titulo?: string; d?: string | null; enlace: string };
export function siguienteDeRuta(slug: string, rutas: RutaGuia[], guias: Map<string, { titulo: string; d: string | null }>): SiguientePaso | null {
  for (const r of rutas) {
    const i = r.pasos.indexOf(slug);
    if (i < 0) continue;
    const base = { ruta: r.titulo, color: r.color ?? "azul", paso: i + 1, total: r.pasos.length };
    const sig = r.pasos[i + 1];
    if (sig === undefined) return { ...base, fin: true, enlace: "/biblioteca?seccion=rutas" };
    if (typeof sig === "string") return { ...base, fin: false, titulo: guias.get(sig)?.titulo ?? sig, d: guias.get(sig)?.d ?? null, enlace: `/recursos/${sig}` };
    return { ...base, fin: false, titulo: sig.t, enlace: /repos/.test(sig.url ?? "") ? "/biblioteca?seccion=repos" : "/biblioteca" };
  }
  return null;
}
