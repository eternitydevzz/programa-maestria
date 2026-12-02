// «Mis tareas» (mejora 15, contrato C7; Cristian 2 dic): todo lo que el alumno tiene que hacer en una lista. Con su
// sesión: RLS solo da las clases que ve (veo_clase), sus entregables, sus estados y las tareas suyas o para todos.
import "server-only";
import { cache } from "react";
import type { Perfil } from "@/lib/dal";
import type { TestLista } from "@/lib/acciones/tests";
import { leerClassroom } from "@/lib/datos/programa";
import { firmarPropias } from "@/lib/foto-perfil";
import { clienteServidor } from "@/lib/supabase/servidor";
import { moduloActual, ordenarTareas, type EstadoTarea, type Tarea } from "@/lib/tareas/tareas";

type FilaEstado = { origen: "clase" | "manual"; referencia: string; estado: EstadoTarea | "borrada"; fecha: string };

export const leerMisTareas = cache(async (yo: Perfil): Promise<Tarea[]> => {
  const supabase = await clienteServidor();
  const [modulos, contenido, estados, entregables, manuales, tests] = await Promise.all([
    leerClassroom(yo),
    supabase.from("clases_contenido").select("clase_id, tu_tarea, clases!inner(num, titulo, modulo_id)").not("tu_tarea", "is", null).limit(1000),
    supabase.from("tareas_estado").select("origen, referencia, estado, fecha").eq("alumno_id", yo.id),
    supabase.from("entregables").select("clase_id, estado, creado_en").eq("alumno_id", yo.id).order("creado_en", { ascending: false }),
    supabase.from("tareas").select("id, titulo, detalle, enlace, alumno_id, fecha").order("fecha", { ascending: false }).limit(200),
    supabase.rpc("mis_tests"),
  ]);
  const fallo = contenido.error ?? estados.error ?? manuales.error;
  if (fallo) throw new Error(`No se pudieron leer tus tareas: ${fallo.message}`);
  const est = new Map(((estados.data ?? []) as FilaEstado[]).map((e) => [`${e.origen}:${e.referencia}`, e.estado]));
  const ent = new Map<string, string>();
  for (const e of entregables.data ?? []) if (!ent.has(e.clase_id as string)) ent.set(e.clase_id as string, e.estado as string);   // el último
  // Solo el módulo actual (Cristian, 2 dic: con todos salían 30-37 tareas): el primero abierto que ya empezó y no ha
  // terminado; si no, el primero abierto sin terminar. Sus clases y su examen; el test de nivel y las del equipo, siempre.
  const actual = moduloActual(modulos);
  const abiertos = new Map(actual ? [[actual.id, actual]] : []);
  const estadoDe = (clave: string): EstadoTarea | null => {
    const e = est.get(clave);
    return e === "borrada" ? null : (e ?? "pendiente");
  };

  const lista: Tarea[] = [];
  for (const t of manuales.data ?? []) {
    const e = estadoDe(`manual:${t.id}`);
    if (e) lista.push({ origen: "manual", id: t.id as string, titulo: t.titulo as string, detalle: t.detalle as string, enlace: (t.enlace as string | null) ?? null, grupo: "Del equipo", orden: 0, estado: e, marcable: true });
  }
  for (const t of ((tests.data ?? []) as TestLista[]).filter((x) => !x.borrador && (x.tipo === "nivel" || x.modulo === actual?.codigo))) {
    const m = t.modulo ? modulos.find((x) => x.codigo === t.modulo) : null;
    lista.push({
      origen: t.tipo === "modulo" ? "examen" : "nivel", id: t.id, titulo: t.titulo, detalle: t.tipo === "modulo" ? `Al final de la lista de clases del módulo. +${t.puntos} puntos al aprobarlo.` : `Sube de nivel al aprobarlo (+${t.puntos} puntos).`,
      enlace: m?.primeraClase ? `/classroom/${m.slug}/${m.primeraClase}` : "/classroom", grupo: "Exámenes y tests", orden: 1,
      estado: t.aprobado ? "aprobada" : "pendiente", marcable: false,
    });
  }
  type C = { clase_id: string; tu_tarea: string; clases: { num: string; titulo: string; modulo_id: string } };
  for (const c of (contenido.data ?? []) as unknown as C[]) {
    const m = abiertos.get(c.clases.modulo_id);
    if (!m || !c.tu_tarea.trim()) continue;
    const e = estadoDe(`clase:${c.clase_id}`);
    if (!e) continue;
    lista.push({
      origen: "clase", id: c.clase_id, titulo: `Clase ${c.clases.num} · ${c.clases.titulo}`, detalle: c.tu_tarea, enlace: `/classroom/${m.slug}/${c.clases.num}`,
      grupo: m.titulo, orden: 10 + m.orden, num: c.clases.num, estado: e, marcable: true, entregable: ent.get(c.clase_id) ?? null,
    });
  }
  return ordenarTareas(lista);
});

// Panel → Tareas (equipo): las tareas a mano y las marcadas por los alumnos, con nombre y foto
export type FilaRevision = { alumnoId: string; nombre: string; foto: string | null; origen: "clase" | "manual"; referencia: string; titulo: string; estado: EstadoTarea | "borrada"; fecha: string };
export type TareaManual = { id: string; titulo: string; detalle: string; enlace: string | null; para: string; fecha: string };

export async function leerTareasEquipo(): Promise<{ revision: FilaRevision[]; manuales: TareaManual[]; alumnos: { id: string; nombre: string }[] }> {
  const supabase = await clienteServidor();
  const [estados, manuales, alumnos] = await Promise.all([
    supabase.from("tareas_estado").select("alumno_id, origen, referencia, estado, fecha").neq("estado", "borrada").order("fecha", { ascending: false }).limit(500),
    supabase.from("tareas").select("id, titulo, detalle, enlace, alumno_id, fecha").order("fecha", { ascending: false }).limit(200),
    supabase.from("perfiles").select("id, nombre, foto_url").eq("rol", "alumno").order("nombre").limit(2000),
  ]);
  const fallo = estados.error ?? manuales.error ?? alumnos.error;
  if (fallo) throw new Error(`No se pudieron leer las tareas: ${fallo.message}`);
  const perfiles = (alumnos.data ?? []) as { id: string; nombre: string; foto_url: string | null }[];
  const nombre = new Map(perfiles.map((p) => [p.id, p.nombre]));
  const filas = (estados.data ?? []) as (FilaEstado & { alumno_id: string })[];
  const idsClase = [...new Set(filas.filter((f) => f.origen === "clase").map((f) => f.referencia))];
  const { data: clases } = idsClase.length
    ? await supabase.from("clases").select("id, num, titulo, modulos(codigo)").in("id", idsClase)
    : { data: [] };
  const tituloClase = new Map(((clases ?? []) as unknown as { id: string; num: string; titulo: string; modulos: { codigo: string } | null }[])
    .map((c) => [c.id, `${c.modulos?.codigo ?? ""} · Clase ${c.num} · ${c.titulo}`]));
  const tituloManual = new Map((manuales.data ?? []).map((t) => [t.id as string, t.titulo as string]));
  const fotos = await firmarPropias(perfiles.filter((p) => filas.some((f) => f.alumno_id === p.id)));
  return {
    revision: filas.map((f) => ({
      alumnoId: f.alumno_id, nombre: nombre.get(f.alumno_id) ?? "Alumno", foto: fotos[f.alumno_id] ?? null, origen: f.origen, referencia: f.referencia,
      titulo: (f.origen === "clase" ? tituloClase.get(f.referencia) : tituloManual.get(f.referencia)) ?? "Tarea", estado: f.estado, fecha: f.fecha,
    })),
    manuales: (manuales.data ?? []).map((t) => ({ id: t.id as string, titulo: t.titulo as string, detalle: t.detalle as string, enlace: (t.enlace as string | null) ?? null,
      para: t.alumno_id ? (nombre.get(t.alumno_id as string) ?? "Un alumno") : "Todos", fecha: t.fecha as string })),
    alumnos: perfiles.map((p) => ({ id: p.id, nombre: p.nombre })),
  };
}
