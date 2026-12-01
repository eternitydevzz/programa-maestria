// Lecturas del panel (Fase 5): Resumen (solo admin), lista y ficha de alumnos (admin y revisor), equipo y registro de
// seguridad, anuncios y emails con error. Con la sesión: RLS y las funciones del panel (0602) deciden qué se ve.
import "server-only";
import { zonaValida } from "@/lib/directos/horario";
import type { FilaAlumno } from "@/lib/panel/filtros";
import { negocio, tasaBajas, type FilaSuscripcion } from "@/lib/panel/negocio";
import { miMundo } from "@/lib/datos/mundo";
import { firmarPropias } from "@/lib/foto-perfil";
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";

export type Resumen = Record<string, number | string | null> & { mrr: number; clubPagando: number; cancelanAlMes: number; cancelan: number; tasaBajas: number };

export async function leerResumen(): Promise<{
  r: Resumen;
  modulos: { codigo: string; titulo: string; avance: number; alumnos: number }[];
  entregables: { alumno: string; foto: string | null; clase: string; estado: string }[];
  solicitudes: { nombre: string; creado_en: string }[];
}> {
  const supabase = await clienteServidor();
  const mundo = await miMundo(supabase);
  const [cifras, modulos, subs, entregables, solicitudes] = await Promise.all([
    supabase.rpc("panel_resumen"),
    supabase.rpc("panel_avance_modulos"),
    supabase.from("suscripciones").select("plan, opcion, periodo, estado, importe_centimos, perfiles!inner(estado, es_prueba)"),
    supabase.from("entregables").select("estado, perfiles!entregables_alumno_id_fkey!inner(id, nombre, foto_url, es_prueba), clases(num, modulos(codigo))")
      .eq("perfiles.es_prueba", mundo).order("creado_en", { ascending: false }).limit(5),
    // solicitudes no tiene RLS de lectura (solo el servidor): con la clave secreta, y el Resumen es solo del admin
    clienteAdmin().from("solicitudes").select("nombre, creado_en").eq("estado", "pendiente").eq("es_prueba", mundo).order("creado_en", { ascending: true }).limit(5),
  ]);
  if (cifras.error) throw new Error(`No se pudo leer el resumen: ${cifras.error.message}`);
  const c = cifras.data as Record<string, number | string | null>;
  // El mismo «mundo» que las cifras: el admin de prueba ve las suscripciones de prueba
  const filas = ((subs.data ?? []) as unknown as (Omit<FilaSuscripcion, "cancela_al_final"> & { perfiles: { estado: string; es_prueba: boolean } })[])
    .filter((s) => s.perfiles.es_prueba === mundo)
    .map((s) => ({ ...s, cancela_al_final: s.perfiles.estado === "cancela_al_final" }));
  const dinero = negocio(filas);
  type E = { estado: string; perfiles: { id: string; nombre: string; foto_url: string | null } | null; clases: { num: string; modulos: { codigo: string } | null } | null };
  const filasE = (entregables.data ?? []) as unknown as E[];
  // Con la foto de quien lo envió (Cristian, 4 nov: «que todo pida la foto»)
  const fotos = await firmarPropias(filasE.flatMap((e) => (e.perfiles ? [e.perfiles] : [])));
  return {
    r: { ...c, ...dinero, tasaBajas: tasaBajas(Number(c.bajas_mes ?? 0), Number(c.con_acceso ?? 0)) },
    modulos: (modulos.data ?? []) as { codigo: string; titulo: string; avance: number; alumnos: number }[],
    entregables: filasE.map((e) => ({ alumno: e.perfiles?.nombre ?? "—", foto: (e.perfiles && fotos[e.perfiles.id]) || null, clase: `${e.clases?.modulos?.codigo ?? "—"} · ${e.clases?.num ?? ""}`, estado: e.estado })),
    solicitudes: (solicitudes.data ?? []) as { nombre: string; creado_en: string }[],
  };
}

export async function leerAlumnos(): Promise<FilaAlumno[]> {
  const supabase = await clienteServidor();
  const { data, error } = await supabase.rpc("panel_alumnos");
  if (error) throw new Error(`No se pudo leer la lista de alumnos: ${error.message}`);
  // Con su foto (Cristian, 4 nov): firmada 1 hora; sin foto, la inicial de color
  const filas = (data ?? []) as FilaAlumno[];
  const fotos = await firmarPropias(filas);
  return filas.map((f) => ({ ...f, foto: fotos[f.id] ?? null }));
}

export type Ficha = {
  alumno: FilaAlumno;
  whatsapp: string | null;
  modulos: { codigo: string; titulo: string; hechas: number; total: number }[];
  entregables: { id: string; clase: string; estado: string; creado_en: string }[];
  maestro: { total: number; conIa: number };
  simulador: { hoy: number; total: number };
  suscripcion: { opcion: string; periodo: string; estado: string; cuotas_total: number | null; cuotas_pagadas: number; fin_periodo: string | null } | null;
  stripeCustomer: string | null;
  borrado: { id: string; motivo: string | null; pedido_en: string } | null;
  // «Antes de empezar» (27 nov; 1 dic: DNI y las 10 respuestas, que solo ve el equipo): lo que rellenó y el contrato vigente
  onboarding: { nombre_completo: string; whatsapp: string | null; pais: string | null; ciudad: string | null; direccion: string | null;
    compra_como: string; empresa_nombre: string | null; programa: "grupal" | "vip" | "club" | null; forma_pago: string | null; datos_en: string | null;
    dni: string | null; respuestas: Record<string, unknown> | null; respuestas_en: string | null } | null;
  contrato: { id: string; programa: "grupal" | "vip" | "club"; version: string; firmado_en: string } | null;
};

export async function leerFicha(alumno: FilaAlumno): Promise<Ficha> {
  const supabase = await clienteServidor();
  const hace30 = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const hace2d = new Date(Date.now() - 2 * 86_400_000).toISOString();
  const [perfil, progreso, clases, entregables, maestro, sus, borrado, simTotal, simRecientes, ob, contrato] = await Promise.all([
    supabase.from("perfiles").select("whatsapp, stripe_customer_id, zona_horaria").eq("id", alumno.id).maybeSingle(),
    supabase.from("progreso").select("clase_id").eq("alumno_id", alumno.id),
    supabase.from("clases").select("id, solo_completo, modulos!inner(codigo, titulo, orden, es_bonus)").eq("estado", "publicada"),
    supabase.from("entregables").select("id, estado, creado_en, clases(num, modulos(codigo))").eq("alumno_id", alumno.id).order("creado_en", { ascending: false }).limit(10),
    supabase.from("preguntas_maestro").select("fuente").eq("alumno_id", alumno.id).gte("fecha", hace30),
    supabase.from("suscripciones").select("opcion, periodo, estado, cuotas_total, cuotas_pagadas, fin_periodo").eq("alumno_id", alumno.id).order("creado_en", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("borrados_pedidos").select("id, motivo, pedido_en").eq("alumno_id", alumno.id).eq("estado", "pendiente").maybeSingle(),
    // Simulador (§8.3): cada llamada empezada gasta un uso del día y crea su fila (api/simulador); RLS «mis llamadas» deja al equipo
    supabase.from("simulador_llamadas").select("id", { count: "exact", head: true }).eq("alumno_id", alumno.id),
    supabase.from("simulador_llamadas").select("fecha").eq("alumno_id", alumno.id).gte("fecha", hace2d),
    supabase.from("onboarding").select("nombre_completo, whatsapp, pais, ciudad, direccion, compra_como, empresa_nombre, programa, forma_pago, datos_en, dni, respuestas, respuestas_en").eq("alumno_id", alumno.id).maybeSingle(),
    supabase.from("contratos").select("id, programa, version, firmado_en").eq("alumno_id", alumno.id).eq("vigente", true).maybeSingle(),
  ]);
  const hechas = new Set((progreso.data ?? []).map((p) => p.clase_id as string));
  type C = { id: string; solo_completo: boolean; modulos: { codigo: string; titulo: string; orden: number; es_bonus: boolean } };
  const porModulo = new Map<string, { codigo: string; titulo: string; orden: number; hechas: number; total: number }>();
  for (const c of (clases.data ?? []) as unknown as C[]) {
    if (c.modulos.es_bonus || (alumno.plan === "membresia" && c.solo_completo)) continue;
    const m = porModulo.get(c.modulos.codigo) ?? { codigo: c.modulos.codigo, titulo: c.modulos.titulo, orden: c.modulos.orden, hechas: 0, total: 0 };
    m.total++;
    if (hechas.has(c.id)) m.hechas++;
    porModulo.set(c.modulos.codigo, m);
  }
  type E = { id: string; estado: string; creado_en: string; clases: { num: string; modulos: { codigo: string } | null } | null };
  const preguntas = (maestro.data ?? []) as { fuente: string }[];
  // «Hoy» en la zona del alumno, como el límite del día (hoy_de)
  const z = perfil.data?.zona_horaria as string | null;
  const zona = z && zonaValida(z) ? z : "America/New_York";
  const dia = (f: string | Date) => new Date(f).toLocaleDateString("en-CA", { timeZone: zona });
  const hoy = dia(new Date());
  return {
    alumno,
    whatsapp: (perfil.data?.whatsapp as string | null) ?? null,
    modulos: [...porModulo.values()].sort((a, b) => a.orden - b.orden).filter((m) => m.hechas > 0 || m.total > 0).map(({ codigo, titulo, hechas: h, total }) => ({ codigo, titulo, hechas: h, total })),
    entregables: ((entregables.data ?? []) as unknown as E[]).map((e) => ({ id: e.id, estado: e.estado, creado_en: e.creado_en, clase: `${e.clases?.modulos?.codigo ?? "—"} · ${e.clases?.num ?? ""}` })),
    maestro: { total: preguntas.length, conIa: preguntas.filter((p) => p.fuente === "ia").length },
    simulador: { hoy: ((simRecientes.data ?? []) as { fecha: string }[]).filter((l) => dia(l.fecha) === hoy).length, total: simTotal.count ?? 0 },
    suscripcion: (sus.data as Ficha["suscripcion"]) ?? null,
    stripeCustomer: (perfil.data?.stripe_customer_id as string | null) ?? null,
    borrado: (borrado.data as Ficha["borrado"]) ?? null,
    onboarding: (ob.data as Ficha["onboarding"]) ?? null,
    contrato: (contrato.data as Ficha["contrato"]) ?? null,
  };
}

export async function leerEquipo(): Promise<{ equipo: { id: string; nombre: string; email: string; rol: string }[]; registro: { accion: string; objeto: string; fecha: string; quien: string | null }[] }> {
  const supabase = await clienteServidor();
  const [equipo, registro] = await Promise.all([
    supabase.from("perfiles").select("id, nombre, email, rol").neq("rol", "alumno").order("rol"),
    supabase.from("auditoria").select("accion, objeto, fecha, perfiles(nombre)").in("accion", ["entrada_fallida", "acceso_denegado", "cambio_rol"]).order("fecha", { ascending: false }).limit(50),
  ]);
  type R = { accion: string; objeto: string; fecha: string; perfiles: { nombre: string } | null };
  return {
    equipo: (equipo.data ?? []) as { id: string; nombre: string; email: string; rol: string }[],
    registro: ((registro.data ?? []) as unknown as R[]).map((r) => ({ accion: r.accion, objeto: r.objeto, fecha: r.fecha, quien: r.perfiles?.nombre ?? null })),
  };
}

export async function leerAnuncios(): Promise<{ id: string; titulo: string; texto: string; enlace: string | null; desde: string; hasta: string | null; activo: boolean }[]> {
  const supabase = await clienteServidor();
  const { data } = await supabase.from("anuncios").select("id, titulo, texto, enlace, desde, hasta, activo").order("desde", { ascending: false }).limit(50);
  return (data ?? []) as { id: string; titulo: string; texto: string; enlace: string | null; desde: string; hasta: string | null; activo: boolean }[];
}

// El anuncio que ve el alumno en Inicio: el activo más reciente (RLS ya filtra activo, en fecha y con acceso)
export async function leerAnuncioActivo(): Promise<{ titulo: string; texto: string; enlace: string | null } | null> {
  const supabase = await clienteServidor();
  const { data } = await supabase.from("anuncios").select("titulo, texto, enlace").order("desde", { ascending: false }).limit(1).maybeSingle();
  return (data as { titulo: string; texto: string; enlace: string | null } | null) ?? null;
}

export async function leerAjustesEmails(): Promise<{ textos: Record<string, Record<string, string>>; errores: { tipo: number; para: string; error: string | null; fecha: string }[] }> {
  const supabase = await clienteServidor();
  const [t, e] = await Promise.all([
    supabase.from("ajustes").select("valor").eq("clave", "textos_emails").maybeSingle(),
    supabase.from("emails_salida").select("tipo, para, error, fecha").eq("estado", "error").order("fecha", { ascending: false }).limit(20),
  ]);
  return { textos: (t.data?.valor ?? {}) as Record<string, Record<string, string>>, errores: (e.data ?? []) as { tipo: number; para: string; error: string | null; fecha: string }[] };
}
