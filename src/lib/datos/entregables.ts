// Entregables (Fase 4): lo que ve el alumno en su clase y la bandeja del revisor. Todo con la sesión: RLS decide
// (el alumno, solo los suyos; revisor y admin, todos; la pre-revisión de la IA, solo revisor y admin).
import "server-only";
import type { EstadoEntregable, Prerevision } from "@/lib/entregables/reglas";
import { miMundo } from "@/lib/datos/mundo";
import { clienteServidor } from "@/lib/supabase/servidor";

export type MiEntregable = { id: string; texto: string | null; enlace: string | null; estado: EstadoEntregable; feedback: string | null; creado_en: string; revisado_en: string | null };

// Los envíos del alumno en una clase, del más nuevo al más viejo (el historial)
export async function leerMisEntregables(alumnoId: string, claseId: string): Promise<MiEntregable[]> {
  const supabase = await clienteServidor();
  const { data, error } = await supabase
    .from("entregables")
    .select("id, texto, enlace, estado, feedback, creado_en, revisado_en")
    .eq("alumno_id", alumnoId)
    .eq("clase_id", claseId)
    .order("creado_en", { ascending: false });
  if (error) throw new Error(`No se pudieron leer tus entregables: ${error.message}`);
  return (data ?? []) as MiEntregable[];
}

// Su último entregable para Inicio (§7.3): estado y clase, con el enlace a la clase
export type UltimoEntregable = { estado: EstadoEntregable; creado_en: string; clase: { num: string; titulo: string; codigo: string; slug: string } | null };
export async function leerUltimoEntregable(alumnoId: string): Promise<UltimoEntregable | null> {
  const supabase = await clienteServidor();
  const { data, error } = await supabase
    .from("entregables")
    .select("estado, creado_en, clases(num, titulo, modulos(codigo, slug))")
    .eq("alumno_id", alumnoId)
    .order("creado_en", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(`No se pudo leer tu último entregable: ${error.message}`);
  if (!data) return null;
  type F = { estado: EstadoEntregable; creado_en: string; clases: { num: string; titulo: string; modulos: { codigo: string; slug: string } | null } | null };
  const f = data as unknown as F;
  const c = f.clases;
  return { estado: f.estado, creado_en: f.creado_en, clase: c && c.modulos ? { num: c.num, titulo: c.titulo, codigo: c.modulos.codigo, slug: c.modulos.slug } : null };
}

export type FilaBandeja = {
  id: string;
  estado: EstadoEntregable;
  creado_en: string;
  alumno: string;
  alumnoId: string;
  clase: string;       // «M04 · 05 · Título»
  valoraciones: string[];   // pre-revisión de la IA, un punto por criterio (cumple, a_medias, no_cumple, sin_evaluar)
};

type FilaBD = {
  id: string; estado: EstadoEntregable; creado_en: string;
  perfiles: { id: string; nombre: string } | null;
  clases: { num: string; titulo: string; modulos: { codigo: string } | null } | null;
  entregables_prerevision: { resultado: { criterios?: { valoracion: string }[] } | null } | { resultado: { criterios?: { valoracion: string }[] } | null }[] | null;
};
const nombreClase = (c: FilaBD["clases"]) => (c ? `${c.modulos?.codigo ?? "—"} · ${c.num} · ${c.titulo}` : "—");

// Bandeja: las pendientes, las más viejas primero; las revisadas, las más nuevas primero (máx. 200)
export async function leerBandeja(estado: EstadoEntregable): Promise<{ filas: FilaBandeja[]; cuenta: Record<EstadoEntregable, number> }> {
  const supabase = await clienteServidor();
  // Solo los del mismo mundo: el revisor real no ve los entregables de las cuentas de prueba
  const mundo = await miMundo(supabase);
  const contar = (e: EstadoEntregable) => supabase.from("entregables").select("id, perfiles!entregables_alumno_id_fkey!inner(es_prueba)", { count: "exact", head: true })
    .eq("estado", e).eq("perfiles.es_prueba", mundo);
  const [lista, enviado, aprobado, aCorregir] = await Promise.all([
    supabase
      .from("entregables")
      .select("id, estado, creado_en, perfiles!entregables_alumno_id_fkey!inner(id, nombre, es_prueba), clases(num, titulo, modulos(codigo)), entregables_prerevision(resultado)")
      .eq("estado", estado)
      .eq("perfiles.es_prueba", mundo)
      .order("creado_en", { ascending: estado === "enviado" })
      .limit(200),
    contar("enviado"),
    contar("aprobado"),
    contar("a_corregir"),
  ]);
  if (lista.error) throw new Error(`No se pudo leer la bandeja: ${lista.error.message}`);
  const filas = ((lista.data ?? []) as unknown as FilaBD[]).map((f) => ({
    id: f.id, estado: f.estado, creado_en: f.creado_en, alumno: f.perfiles?.nombre ?? "—", alumnoId: f.perfiles?.id ?? f.id, clase: nombreClase(f.clases),
    valoraciones: ([f.entregables_prerevision].flat()[0]?.resultado?.criterios ?? []).map((c) => c.valoracion),
  }));
  return { filas, cuenta: { enviado: enviado.count ?? 0, aprobado: aprobado.count ?? 0, a_corregir: aCorregir.count ?? 0 } };
}

export type EntregableRevisor = Omit<FilaBandeja, "alumnoId" | "valoraciones"> & {
  texto: string | null;
  enlace: string | null;
  feedback: string | null;
  claseId: string;
  tuTarea: string | null;
  rubrica: string[];
  prerevision: { resultado: Prerevision; modelo: string } | null;
  anteriores: { estado: EstadoEntregable; feedback: string | null; creado_en: string }[];   // historial del alumno en esa clase
};

export async function leerEntregableRevisor(id: string): Promise<EntregableRevisor | null> {
  const supabase = await clienteServidor();
  const { data, error } = await supabase
    .from("entregables")
    .select("id, estado, creado_en, texto, enlace, feedback, alumno_id, clase_id, perfiles!entregables_alumno_id_fkey(nombre), clases(num, titulo, modulos(codigo))")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`No se pudo leer el entregable: ${error.message}`);
  if (!data) return null;
  const f = data as unknown as FilaBD & { texto: string | null; enlace: string | null; feedback: string | null; alumno_id: string; clase_id: string };
  const [contenido, pre, anteriores] = await Promise.all([
    supabase.from("clases_contenido").select("tu_tarea, rubrica").eq("clase_id", f.clase_id).maybeSingle(),
    supabase.from("entregables_prerevision").select("resultado, modelo").eq("entregable_id", id).maybeSingle(),
    supabase.from("entregables").select("estado, feedback, creado_en").eq("alumno_id", f.alumno_id).eq("clase_id", f.clase_id).neq("id", id).order("creado_en", { ascending: false }),
  ]);
  return {
    id: f.id, estado: f.estado, creado_en: f.creado_en, alumno: f.perfiles?.nombre ?? "—", clase: nombreClase(f.clases),
    texto: f.texto, enlace: f.enlace, feedback: f.feedback, claseId: f.clase_id,
    tuTarea: (contenido.data?.tu_tarea as string | null) ?? null,
    rubrica: (contenido.data?.rubrica as string[] | null) ?? [],
    prerevision: (pre.data as EntregableRevisor["prerevision"]) ?? null,
    anteriores: (anteriores.data ?? []) as EntregableRevisor["anteriores"],
  };
}

// Para el contador del menú del Panel (lo coloca el director)
export async function pendientesEntregables(): Promise<number> {
  const supabase = await clienteServidor();
  const mundo = await miMundo(supabase);
  const { count } = await supabase.from("entregables").select("id, perfiles!entregables_alumno_id_fkey!inner(es_prueba)", { count: "exact", head: true })
    .eq("estado", "enviado").eq("perfiles.es_prueba", mundo);
  return count ?? 0;
}
