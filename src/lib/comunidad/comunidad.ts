// Comunidad real (migración 202611030001): lo que se valida al publicar y comentar, y cómo se pinta cada fila en el muro.
// Sin dependencias de servidor: se prueba con Vitest. Las publicaciones de demo (lib/demo) conviven debajo de momento.
import { z } from "zod";
import type { Autor, Categoria, Publicacion } from "@/lib/demo";
import type { FilaRanking } from "@/lib/ranking";

export const CATEGORIAS_ALUMNO = ["Victorias", "Preguntas", "Entregables", "General"] as const satisfies readonly Categoria[];

export const esquemaPublicar = z.object({
  categoria: z.enum(["Anuncios", ...CATEGORIAS_ALUMNO]),
  titulo: z.string().trim().min(1, "Escribe un título.").max(200, "El título: como mucho 200 caracteres."),
  texto: z.string().trim().max(5000, "El texto: como mucho 5.000 caracteres."),
  comoEquipo: z.boolean(),
});
export const esquemaComentar = z.object({
  publicacionId: z.uuid(),
  texto: z.string().trim().min(1, "Escribe tu comentario.").max(2000, "El comentario: como mucho 2.000 caracteres."),
  comoEquipo: z.boolean(),
});

// «Valentina Ríos» → «VR»; vacío → «·»
export const iniciales = (nombre: string): string =>
  nombre.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join("") || "·";

// «ahora», «hace 5 min», «hace 3 h», «hace 2 días» y, a partir de una semana, la fecha («12 oct»)
export function haceCuanto(fecha: string | Date, ahora: Date = new Date()): string {
  const f = typeof fecha === "string" ? new Date(fecha) : fecha;
  const min = Math.floor((ahora.getTime() - f.getTime()) / 60_000);
  if (min < 1) return "ahora";
  if (min < 60) return `hace ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.floor(h / 24);
  if (d < 7) return d === 1 ? "hace 1 día" : `hace ${d} días`;
  return f.toLocaleDateString("es", { day: "numeric", month: "short" });
}

export type FilaPublicacion = {
  id: string; autor_id: string; autor_nombre: string; como_equipo: boolean; categoria: Categoria; titulo: string; texto: string;
  fijada: boolean; creada_en: string;
};
export type FilaComentario = { id: string; publicacion_id: string; autor_id: string; autor_nombre: string; como_equipo: boolean; texto: string; creada_en: string };
export type FilaMeGusta = { publicacion_id: string; alumno_id: string };

export type ComentarioVista = { id: string; autor: Autor; texto: string; hace: string; puedoBorrar: boolean };
// Una publicación de verdad: la de demo más sus comentarios, si le di «me gusta» y si puedo borrarla o fijarla
export type PublicacionVista = Publicacion & {
  real?: { comentarios: ComentarioVista[]; ultimoComentario: string | null; meGustaYo: boolean; puedoBorrar: boolean; puedoFijar: boolean };
};

// Nombre corto «Nombre I.», como el Ranking (nombre_corto() de la base; Cristian, 3 nov). El del equipo, tal cual
export const nombreCorto = (nombre: string): string => {
  const [n, ap] = nombre.trim().split(/\s+/);
  return ap ? `${n} ${ap[0]!.toUpperCase()}.` : (n ?? "");
};
// Foto del «Equipo Maestria»: el logo de la marca (public/marca/logo.png)
export const FOTO_EQUIPO = "/marca/logo.png";
const autorDe = (nombre: string, comoEquipo: boolean, foto?: string): Autor => ({
  nombre: comoEquipo ? nombre : nombreCorto(nombre), iniciales: comoEquipo ? "CM" : iniciales(nombre), nivel: 0, color: "",
  ...(comoEquipo ? { rol: "Equipo", foto: FOTO_EQUIPO } : foto ? { foto } : {}),
});

// Filas de la base de datos → lo que pinta el muro. Las fijadas primero (y entre ellas, los Anuncios: la bienvenida va la
// primera); después, de la más nueva a la más vieja. fotos: la foto ACTUAL de cada autor (id → URL firmada), no la que tenía
// al publicar: al cambiar de foto se borra la vieja, y así quien pone su foto después la ve también en lo que ya publicó.
const peso = (p: FilaPublicacion) => (p.fijada ? (p.categoria === "Anuncios" ? 2 : 1) : 0);
export function aVista(
  filas: { publicaciones: FilaPublicacion[]; comentarios: FilaComentario[]; meGusta: FilaMeGusta[]; fotos?: Record<string, string> },
  yo: { id: string; equipo: boolean },
  ahora: Date = new Date(),
): PublicacionVista[] {
  return [...filas.publicaciones]
    .sort((a, b) => peso(b) - peso(a) || b.creada_en.localeCompare(a.creada_en))
    .map((p) => {
      const comentarios = filas.comentarios
        .filter((c) => c.publicacion_id === p.id)
        .sort((a, b) => a.creada_en.localeCompare(b.creada_en))
        .map((c) => ({ id: c.id, autor: autorDe(c.autor_nombre, c.como_equipo, filas.fotos?.[c.autor_id]), texto: c.texto, hace: haceCuanto(c.creada_en, ahora), puedoBorrar: yo.equipo || c.autor_id === yo.id }));
      const gustos = filas.meGusta.filter((m) => m.publicacion_id === p.id);
      const meGustaYo = gustos.some((m) => m.alumno_id === yo.id);
      const ultimos = [...new Map(comentarios.slice(-3).map((c) => [c.autor.nombre, c.autor])).values()];
      return {
        id: p.id, autor: autorDe(p.autor_nombre, p.como_equipo, filas.fotos?.[p.autor_id]), hace: haceCuanto(p.creada_en, ahora), categoria: p.categoria,
        titulo: p.titulo, texto: p.texto, fijada: p.fijada,
        likes: gustos.length - (meGustaYo ? 1 : 0),   // el muro suma 1 si «me gusta» está marcado
        comentarios: comentarios.length, quienesComentan: ultimos,
        real: { comentarios, ultimoComentario: comentarios.at(-1)?.hace ?? null, meGustaYo, puedoBorrar: yo.equipo || p.autor_id === yo.id, puedoFijar: yo.equipo },
      };
    });
}

// Líderes del lateral (Cristian, 4 nov): las filas de ranking() → los N primeros con puntos y, aparte, mi fila (soy_yo).
// La foto ya llega firmada (firmarFotos). Sin puntos no sale nadie.
export type Lider = { puesto: number; nombre: string; puntos: number; foto: string | null; yo: boolean };
export type ListaLideres = { primeros: Lider[]; yo: Lider | null };
export function aLideres(filas: FilaRanking[], cuantos = 5): ListaLideres {
  const con = filas.filter((f) => f.puntos > 0).map((f) => ({ puesto: f.puesto, nombre: f.nombre, puntos: f.puntos, foto: f.foto_url, yo: f.soy_yo }));
  return { primeros: con.slice(0, cuantos), yo: con.find((l) => l.yo) ?? null };
}

// El código de error de la base de datos → un mensaje que entiende cualquiera
export function mensajeError(mensaje: string | undefined): string {
  if (mensaje?.includes("demasiadas")) return "Has publicado mucho en poco tiempo. Espera un rato y vuelve a intentarlo.";
  if (mensaje?.includes("solo_equipo")) return "Los anuncios solo los publica el equipo.";
  return "No se ha podido guardar. Revisa tu conexión y vuelve a intentarlo.";
}
