// Oleada 4 (2 dic): datos de la Bolsa de trabajo (10), Canjear puntos (16), Buzón de mejoras (13) y Mentores (14).
// Con la sesión: RLS y las funciones de 202612021500_oleada4.sql deciden qué ve cada uno.
import "server-only";
import { firmarPropias } from "@/lib/foto-perfil";
import { clienteServidor } from "@/lib/supabase/servidor";

const falla = (que: string, e: { message: string } | null) => { if (e) throw new Error(`No se pudo leer ${que}: ${e.message}`); };

// ---------- Bolsa ----------
export type Fase = { id: string; orden: number; nombre: string; puntos: number };
export type EstadoFase = "pendiente" | "hecha" | "aprobada" | "devuelta";
export type Oferta = { id: string; titulo: string; subtitulo: string; info: string; activa: boolean; proximamente: boolean; fases: Fase[];
  postulacion: { id: string; fecha: string; fases: Record<string, EstadoFase> } | null };
export type Terminado = { oferta: string; alumno: string; empezado: string; terminado: string; puntos: number };

export async function leerBolsa(alumnoId: string): Promise<Oferta[]> {
  const supabase = await clienteServidor();
  const [ofertas, fases, posts, marcas] = await Promise.all([
    supabase.from("bolsa_ofertas").select("id, titulo, subtitulo, info, activa, proximamente").order("fecha", { ascending: false }),
    supabase.from("bolsa_fases").select("id, oferta_id, orden, nombre, puntos").order("orden"),
    supabase.from("bolsa_postulaciones").select("id, oferta_id, fecha").eq("alumno_id", alumnoId),
    supabase.from("bolsa_fases_alumno").select("postulacion_id, fase_id, estado"),
  ]);
  falla("la bolsa", ofertas.error ?? fases.error ?? posts.error ?? marcas.error);
  return (ofertas.data ?? []).map((o) => {
    const p = (posts.data ?? []).find((x) => x.oferta_id === o.id);
    return {
      ...(o as Omit<Oferta, "fases" | "postulacion">),
      fases: (fases.data ?? []).filter((f) => f.oferta_id === o.id) as Fase[],
      postulacion: p ? { id: p.id as string, fecha: p.fecha as string, fases: Object.fromEntries((marcas.data ?? []).filter((m) => m.postulacion_id === p.id).map((m) => [m.fase_id, m.estado])) } : null,
    };
  });
}

// Proyectos terminados de la comunidad (bolsa_terminados: quién, cuánto tardó y sus puntos)
export async function leerTerminados(): Promise<Terminado[]> {
  const { data, error } = await (await clienteServidor()).rpc("bolsa_terminados");
  falla("los proyectos terminados", error);
  return (data ?? []) as Terminado[];
}

export type PostulacionEquipo = { id: string; ofertaId: string; oferta: string; alumno: string; foto: string | null; mensaje: string; portafolio: string; fecha: string;
  fases: { id: string; nombre: string; puntos: number; estado: EstadoFase }[] };

export async function leerBolsaEquipo(): Promise<{ ofertas: (Omit<Oferta, "postulacion"> & { postulaciones: number })[]; postulaciones: PostulacionEquipo[] }> {
  const supabase = await clienteServidor();
  const [ofertas, fases, posts, marcas] = await Promise.all([
    supabase.from("bolsa_ofertas").select("id, titulo, subtitulo, info, activa, proximamente").order("fecha", { ascending: false }),
    supabase.from("bolsa_fases").select("id, oferta_id, orden, nombre, puntos").order("orden"),
    supabase.from("bolsa_postulaciones").select("id, oferta_id, alumno_id, mensaje, portafolio, fecha, perfiles(id, nombre, foto_url)").order("fecha", { ascending: false }).limit(500),
    supabase.from("bolsa_fases_alumno").select("postulacion_id, fase_id, estado"),
  ]);
  falla("la bolsa", ofertas.error ?? fases.error ?? posts.error ?? marcas.error);
  type P = { id: string; oferta_id: string; mensaje: string; portafolio: string; fecha: string; perfiles: { id: string; nombre: string; foto_url: string | null } | null };
  const filas = (posts.data ?? []) as unknown as P[];
  const fotos = await firmarPropias(filas.flatMap((p) => (p.perfiles ? [p.perfiles] : [])));
  const fasesDe = (oferta: string) => (fases.data ?? []).filter((f) => f.oferta_id === oferta) as (Fase & { oferta_id: string })[];
  return {
    ofertas: (ofertas.data ?? []).map((o) => ({ ...(o as Omit<Oferta, "fases" | "postulacion">), fases: fasesDe(o.id as string), postulaciones: filas.filter((p) => p.oferta_id === o.id).length })),
    postulaciones: filas.map((p) => ({
      id: p.id, ofertaId: p.oferta_id, oferta: ((ofertas.data ?? []).find((o) => o.id === p.oferta_id)?.titulo as string) ?? "", alumno: p.perfiles?.nombre ?? "Alumno",
      foto: p.perfiles ? fotos[p.perfiles.id] ?? null : null, mensaje: p.mensaje, portafolio: p.portafolio, fecha: p.fecha,
      fases: fasesDe(p.oferta_id).map((f) => ({ id: f.id, nombre: f.nombre, puntos: f.puntos,
        estado: ((marcas.data ?? []).find((m) => m.postulacion_id === p.id && m.fase_id === f.id)?.estado as EstadoFase) ?? "pendiente" })),
    })),
  };
}

// ---------- Canjes ----------
export type Canje = { id: string; premio: string; opcion: string | null; puntos: number; estado: "pendiente" | "aprobado" | "rechazado"; fecha: string; alumno?: string; foto?: string | null };

export async function leerMisCanjes(alumnoId: string): Promise<{ saldo: number; ganados: number; estrellas: number; canjes: Canje[]; bloqueados: string[] }> {
  const supabase = await clienteServidor();
  const [saldo, puntos, estrellas, canjes, bloq] = await Promise.all([
    supabase.rpc("mi_saldo"),
    supabase.from("puntos").select("puntos").eq("alumno_id", alumnoId),
    supabase.from("estrellas").select("id", { count: "exact", head: true }).eq("alumno_id", alumnoId),
    supabase.from("canjes").select("id, premio, opcion, puntos, estado, fecha").eq("alumno_id", alumnoId).order("fecha", { ascending: false }),
    supabase.from("premios_bloqueados").select("premio").eq("alumno_id", alumnoId),   // ya canjeados fuera (Cristian, 2 dic)
  ]);
  falla("tus puntos", saldo.error ?? puntos.error ?? canjes.error);
  return { saldo: (saldo.data as number | null) ?? 0, ganados: (puntos.data ?? []).reduce((n, p) => n + (p.puntos as number), 0),
    estrellas: estrellas.count ?? 0, canjes: (canjes.data ?? []) as Canje[], bloqueados: (bloq.data ?? []).map((b) => b.premio as string) };
}

export async function leerCanjesEquipo(): Promise<Canje[]> {
  const supabase = await clienteServidor();
  const { data, error } = await supabase.from("canjes").select("id, premio, opcion, puntos, estado, fecha, perfiles!canjes_alumno_id_fkey(id, nombre, foto_url)")
    .order("fecha", { ascending: false }).limit(300);
  falla("los canjes", error);
  type F = Canje & { perfiles: { id: string; nombre: string; foto_url: string | null } | null };
  const filas = (data ?? []) as unknown as F[];
  const fotos = await firmarPropias(filas.flatMap((f) => (f.perfiles ? [f.perfiles] : [])));
  return filas.map(({ perfiles, ...c }) => ({ ...c, alumno: perfiles?.nombre ?? "Alumno", foto: perfiles ? fotos[perfiles.id] ?? null : null }));
}

// ---------- Buzón ----------
export type Propuesta = { id: string; titulo: string; texto: string; estado: "nueva" | "en_marcha" | "hecha"; fecha: string; autor: string; mia: boolean; votos: number; yo_voto: boolean };

export async function leerBuzon(): Promise<Propuesta[]> {
  const { data, error } = await (await clienteServidor()).rpc("buzon_lista");
  falla("el buzón", error);
  return (data ?? []) as Propuesta[];
}

// ---------- Mentores ----------
export type Mentor = { id: string; nombre: string; activo: boolean; perfil_id: string | null };
export type Mensaje = { id: string; de_alumno: boolean; texto: string; leido: boolean; fecha: string };

export async function leerMentores(): Promise<Mentor[]> {
  const { data, error } = await (await clienteServidor()).from("mentores").select("id, nombre, activo, perfil_id").order("orden");
  falla("los mentores", error);
  return (data ?? []) as Mentor[];
}

export async function leerChat(alumnoId: string, mentorId: string): Promise<Mensaje[]> {
  const { data, error } = await (await clienteServidor()).from("mentor_mensajes").select("id, de_alumno, texto, leido, fecha")
    .eq("alumno_id", alumnoId).eq("mentor_id", mentorId).order("fecha").limit(500);
  falla("el chat", error);
  return (data ?? []) as Mensaje[];
}

// No leídos del alumno por mentor (los que le escribió el mentor y no ha abierto)
export async function noLeidosAlumno(alumnoId: string): Promise<Record<string, number>> {
  const { data } = await (await clienteServidor()).from("mentor_mensajes").select("mentor_id").eq("alumno_id", alumnoId).eq("de_alumno", false).eq("leido", false);
  const n: Record<string, number> = {};
  for (const m of data ?? []) n[m.mentor_id as string] = (n[m.mentor_id as string] ?? 0) + 1;
  return n;
}

// Bandeja del mentor: un chat por alumno, con su último mensaje y los no leídos
export type ChatMentor = { alumnoId: string; nombre: string; foto: string | null; ultimo: string; fecha: string; noLeidos: number };

export async function leerBandejaMentor(mentorId: string): Promise<ChatMentor[]> {
  const supabase = await clienteServidor();
  const { data, error } = await supabase.from("mentor_mensajes").select("alumno_id, de_alumno, texto, leido, fecha").eq("mentor_id", mentorId).order("fecha", { ascending: false }).limit(2000);
  falla("tus chats", error);
  const chats = new Map<string, ChatMentor>();
  for (const m of data ?? []) {
    const id = m.alumno_id as string;
    const c = chats.get(id) ?? { alumnoId: id, nombre: "Alumno", foto: null, ultimo: m.texto as string, fecha: m.fecha as string, noLeidos: 0 };
    if (m.de_alumno && !m.leido) c.noLeidos += 1;
    chats.set(id, c);
  }
  const ids = [...chats.keys()];
  if (ids.length) {
    const { data: perfiles } = await supabase.from("perfiles").select("id, nombre, foto_url").in("id", ids);
    const fotos = await firmarPropias((perfiles ?? []) as { id: string; foto_url: string | null }[]);
    for (const p of perfiles ?? []) { const c = chats.get(p.id as string); if (c) { c.nombre = p.nombre as string; c.foto = fotos[p.id as string] ?? null; } }
  }
  return [...chats.values()];
}
