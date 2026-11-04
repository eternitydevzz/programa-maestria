// Maestro sin IA (Cristian, 3 nov): si no hay respuesta guardada, responde con lo que hay en las clases y en la
// Biblioteca, sin gastar tokens. Aquí lo que no necesita base de datos (para Vitest): sacar las palabras clave, ver si
// pregunta por un módulo, decidir si lo encontrado sirve y escribir la respuesta. La búsqueda, en la base:
// maestro_buscar_contenido y maestro_clases_modulo (respetan plan y drip). El orden, en src/app/api/maestro/route.ts.

// Palabras que no dicen de qué va la pregunta: vacías del español y las de pedir algo a Maestro
const VACIAS = new Set(`a al algo algun alguna alguno ante antes aqui asi aun bien cada como con contra cual cuales cuando
cuanto cuantos de del desde donde dos el ella ellas ellos en entre era es esa ese eso esta este esto estos estas hay hace
hacer la las le les lo los mas me mi mis muy nada ni no nos o otra otro para pero poco por porque puedo puede que quien se
sea ser si sin sobre son su sus tambien tan te tengo tiene tienes todo todos tu tus un una uno unos y ya yo
ayuda ayudame clase clases cuentame decir dime dame explica explicame explicar favor hablame modulo modulos necesito
punto puntos quiero resume resumeme resumen resumir sirve saber vale ver ensename ensena guia paso pasos
cinco tres cuatro diez breve corto rapido hola gracias maestro recomiendas recomienda recomiendo hago debo deberia
empiezo empezar elijo elegir usar uso semana hoy manana ahora primero siguiente toca`.split(/\s+/).filter(Boolean));

export const sinTildes = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// Como mucho 8 palabras, sin repetir, sin signos y sin las vacías (se comparan sin tildes; se mandan con ellas)
export function palabrasClave(pregunta: string): string[] {
  const vistas = new Set<string>();
  const out: string[] = [];
  for (const crudo of pregunta.toLowerCase().split(/[^\p{L}\p{N}]+/u)) {
    const base = sinTildes(crudo);
    if (crudo.length < 2 || /^\d+$/.test(crudo) || VACIAS.has(base) || vistas.has(base)) continue;
    vistas.add(base);
    out.push(crudo);
    if (out.length === 8) break;
  }
  return out;
}

// ¿Pide un módulo? Solo si dice «módulo» o pide un resumen, y nombra el título de uno (el más largo que encaje)
export function moduloDeLaPregunta<M extends { titulo: string }>(pregunta: string, modulos: M[]): M | null {
  const q = ` ${sinTildes(pregunta).replace(/[^a-z0-9]+/g, " ")} `;
  if (!/ (modulo|modulos|resume|resumeme|resumen|resumir) /.test(q)) return null;
  let mejor: M | null = null;
  let largo = 0;
  for (const m of modulos) {
    const t = sinTildes(m.titulo).replace(/[^a-z0-9]+/g, " ").trim();
    if (t.length >= 3 && q.includes(` ${t} `) && t.length > largo) { mejor = m; largo = t.length; }
  }
  return mejor;
}

export type Encontrado = { tipo: "clase" | "recurso"; titulo: string; enlace: string; resumen: string | null; aciertos: number; rango: number };

// Lo encontrado sirve si toca al menos la mitad de las palabras clave (con 1 o 2 palabras, todas). Si no, pasa a la IA.
// Y de lo que sirve, solo lo que toca tantas palabras como el mejor (Cristian, 4 nov: en «¿Qué MCP me sirve para Google
// Drive?» salían clases que tocaban 2 palabras delante del recurso que tocaba las 3).
export function utiles(encontrados: Encontrado[], palabras: number, max = 3): Encontrado[] {
  if (!palabras) return [];
  const minimo = palabras <= 2 ? palabras : Math.ceil(palabras / 2);
  const sirven = encontrados.filter((e) => e.aciertos >= minimo);
  const mejor = Math.max(0, ...sirven.map((e) => e.aciertos));
  return sirven.filter((e) => e.aciertos === mejor).slice(0, max);
}

// Primera frase o, si es larga, recortada por palabra (las respuestas son cortas: el detalle está en el enlace)
export function corto(texto: string | null | undefined, max = 180): string | null {
  const t = (texto ?? "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
  if (!t) return null;
  const frase = t.match(/^.+?[.!?](?=\s|$)/)?.[0] ?? t;
  if (frase.length <= max) return frase;
  return `${frase.slice(0, max).replace(/\s+\S*$/, "")}…`;
}

const linea = (titulo: string, enlace: string, resumen: string | null, accion: string) =>
  `**${titulo.replace(/[*[\]]/g, "")}**${resumen ? ` — ${resumen.replace(/[*[\]]/g, "")}` : ""} [${accion} →](${enlace})`;

const lineaEncontrado = (e: Encontrado) => linea(e.titulo, e.enlace, corto(e.resumen), e.tipo === "clase" ? "Ver clase" : "Abrir");

// «Resúmeme el módulo X»: una línea por clase con su resumen y, debajo, lo de la Biblioteca (ejemplo aprobado, 3 nov)
export function textoModulo(
  modulo: { titulo: string; slug: string },
  clases: { num: string; titulo: string; enlace: string; resumen: string | null }[],
  biblioteca: Encontrado[],
): string {
  const titulo = modulo.titulo.replace(/[*[\]]/g, "");
  if (!clases.length)
    return `**${titulo}** todavía no tiene clases abiertas para ti. [Ver el módulo →](/classroom/${modulo.slug})`;
  const partes = [
    `**${titulo}** · ${clases.length} ${clases.length === 1 ? "clase" : "clases"}`,
    "",
    ...clases.map((c, i) => `${i + 1}. ${linea(c.titulo, c.enlace, corto(c.resumen), "Ver clase")}`),
  ];
  const recursos = biblioteca.filter((e) => e.tipo === "recurso").slice(0, 3);
  if (recursos.length) partes.push("", "También en la Biblioteca:", ...recursos.map((e) => `- ${lineaEncontrado(e)}`));
  return partes.join("\n");
}

// El resto: los mejores resultados (ya vienen ordenados de mejor a peor), agrupados en clases y Biblioteca; primero el
// grupo del mejor resultado (Cristian, 4 nov: antes iban siempre primero las clases)
export function textoEncontrados(encontrados: Encontrado[]): string {
  const grupo = (tipo: Encontrado["tipo"], titulo: string) => {
    const de = encontrados.filter((e) => e.tipo === tipo);
    return de.length ? ["", titulo, ...de.map((e) => `- ${lineaEncontrado(e)}`)] : [];
  };
  const clases = grupo("clase", "En tus clases:");
  const recursos = grupo("recurso", "En la Biblioteca:");
  const primeroBiblioteca = encontrados[0]?.tipo === "recurso";
  return ["Esto es lo que tienes sobre eso:", ...(primeroBiblioteca ? [...recursos, ...clases] : [...clases, ...recursos])].join("\n");
}
