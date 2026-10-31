// Exportar en CSV (plan §8.9): alumnos, progreso y entregables. Solo el admin. UTF-8 con BOM y «;» para Excel en
// español (Cristian, 31 oct). Se lee con la sesión del admin: RLS y panel_alumnos() deciden (y el mismo «mundo»).
import { usuarioActual } from "@/lib/dal";
import { aCsv, fechaCsv, type Celda } from "@/lib/panel/csv";
import { clienteServidor } from "@/lib/supabase/servidor";
import { clienteAdmin } from "@/lib/supabase/admin";
import { hoyNY } from "@/lib/horario";

const TIPOS = ["alumnos", "progreso", "entregables"] as const;
type Tipo = (typeof TIPOS)[number];

async function filas(tipo: Tipo): Promise<{ cabecera: string[]; filas: Celda[][] }> {
  const supabase = await clienteServidor();
  const { data: alumnos } = await supabase.rpc("panel_alumnos");
  const lista = (alumnos ?? []) as { id: string; nombre: string; email: string; rol: string; plan: string | null; origen: string; estado: string; fecha_alta: string; acceso_hasta: string | null; acceso_gratis: boolean; ultimo_acceso: string | null; semana: number | null; avance: number | null; puntos: number; nivel: string | null }[];
  const ids = new Set(lista.map((a) => a.id));
  const nombre = new Map(lista.map((a) => [a.id, a]));
  if (tipo === "alumnos") {
    return {
      cabecera: ["Nombre", "Email", "Rol", "Plan", "Origen", "Estado", "Alta", "Fin de acceso", "Gratis", "Último acceso", "Semana", "% avance", "Puntos", "Nivel"],
      filas: lista.map((a) => [a.nombre, a.email, a.rol, a.plan, a.origen, a.estado, fechaCsv(a.fecha_alta), fechaCsv(a.acceso_hasta), a.acceso_gratis, fechaCsv(a.ultimo_acceso), a.semana, a.avance, a.puntos, a.nivel]),
    };
  }
  if (tipo === "progreso") {
    const { data } = await supabase.from("progreso").select("alumno_id, completada_en, clases(num, titulo, modulos(codigo))").order("completada_en");
    type P = { alumno_id: string; completada_en: string; clases: { num: string; titulo: string; modulos: { codigo: string } | null } | null };
    return {
      cabecera: ["Alumno", "Email", "Módulo", "Clase", "Título", "Completada"],
      filas: ((data ?? []) as unknown as P[]).filter((p) => ids.has(p.alumno_id))
        .map((p) => [nombre.get(p.alumno_id)?.nombre, nombre.get(p.alumno_id)?.email, p.clases?.modulos?.codigo, p.clases?.num, p.clases?.titulo, fechaCsv(p.completada_en)]),
    };
  }
  const { data } = await supabase.from("entregables").select("alumno_id, estado, texto, enlace, feedback, creado_en, revisado_en, clases(num, titulo, modulos(codigo))").order("creado_en");
  type E = { alumno_id: string; estado: string; texto: string | null; enlace: string | null; feedback: string | null; creado_en: string; revisado_en: string | null; clases: { num: string; titulo: string; modulos: { codigo: string } | null } | null };
  return {
    cabecera: ["Alumno", "Email", "Módulo", "Clase", "Estado", "Enviado", "Revisado", "Enlace", "Texto", "Feedback"],
    filas: ((data ?? []) as unknown as E[]).filter((e) => ids.has(e.alumno_id))
      .map((e) => [nombre.get(e.alumno_id)?.nombre, nombre.get(e.alumno_id)?.email, e.clases?.modulos?.codigo, e.clases?.num, e.estado, fechaCsv(e.creado_en), fechaCsv(e.revisado_en), e.enlace, e.texto, e.feedback]),
  };
}

export async function GET(_: Request, ctx: RouteContext<"/api/export/[tipo]">): Promise<Response> {
  const yo = await usuarioActual();
  if (!yo || yo.rol !== "admin") return new Response("No encontrado", { status: 404 });
  const { tipo } = await ctx.params;
  if (!TIPOS.includes(tipo as Tipo)) return new Response("No encontrado", { status: 404 });
  const { data: sep } = await clienteAdmin().from("ajustes").select("valor").eq("clave", "csv_separador").maybeSingle();
  const separador = typeof sep?.valor === "string" && sep.valor.length === 1 ? sep.valor : ";";
  const { cabecera, filas: f } = await filas(tipo as Tipo);
  await clienteAdmin().from("auditoria").insert({ quien: yo.id, accion: "exportar_csv", objeto: `csv:${tipo}`, despues: { filas: f.length } });
  const dia = hoyNY();
  return new Response(aCsv(cabecera, f, separador), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${tipo}-${dia}.csv"`, "Cache-Control": "no-store" },
  });
}
