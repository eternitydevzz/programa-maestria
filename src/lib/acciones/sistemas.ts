"use server";
// Panel → Sistemas (plan §8.6e): crear o editar un sistema con su guía por pasos, ordenar (lo mismo sale en el módulo
// Maestria Systems y en la sección Sistemas) y publicar o pasar a borrador. Editor y admin (RLS «editor y admin
// escriben»). La guía se valida con Zod y su HTML se limpia al guardar; usos, necesitas y detalles se conservan.
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { perfilParaAccion } from "@/lib/dal";
import { esquemaOrden, esquemaSistema, type SistemaEditable } from "@/lib/sistemas/guia";
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";
import { fallo, type Resultado } from "@/lib/validacion";

const refrescar = () => { revalidatePath("/admin/sistemas"); revalidatePath("/sistemas", "layout"); };

export async function guardarSistema(s: SistemaEditable): Promise<Resultado<{ id: string }>> {
  const yo = await perfilParaAccion("editor", "admin");
  if (!yo) return fallo("sin_permiso", "No tienes permiso para editar Sistemas.");
  const datos = esquemaSistema.safeParse(s);
  if (!datos.success) {
    const e = datos.error.issues[0];
    return fallo("datos", `${e?.path.join(" › ") ?? ""}: ${e?.message ?? "Revisa los datos."}`);
  }
  const { id, guia, ...campos } = datos.data;
  const supabase = await clienteServidor();
  if (id) {
    const { data: antes } = await supabase.from("sistemas").select("guia").eq("id", id).maybeSingle();
    if (!antes) return fallo("no_existe", "Ese sistema ya no existe.");
    const { error } = await supabase.from("sistemas").update({ ...campos, guia: { ...((antes.guia ?? {}) as object), ...guia } }).eq("id", id);
    if (error) return fallo(error.code === "23505" ? "slug" : "error", error.code === "23505" ? "Ya hay un sistema con ese slug." : "No se ha podido guardar el sistema.");
    await clienteAdmin().from("auditoria").insert({ quien: yo.id, accion: "sistema_editado", objeto: `sistema:${id}`, despues: { ...campos, pasos: guia.pasos.length } });
    refrescar();
    return { ok: true, datos: { id } };
  }
  const { count } = await supabase.from("sistemas").select("id", { count: "exact", head: true });
  const { data, error } = await supabase.from("sistemas")
    .insert({ ...campos, guia: { usos: [], necesitas: [], ...guia }, orden: (count ?? 0) + 1, estado: "borrador" }).select("id").single();
  if (error || !data) return fallo(error?.code === "23505" ? "slug" : "error", error?.code === "23505" ? "Ya hay un sistema con ese slug." : "No se ha podido crear el sistema.");
  await clienteAdmin().from("auditoria").insert({ quien: yo.id, accion: "sistema_nuevo", objeto: `sistema:${data.id}`, despues: campos });
  refrescar();
  return { ok: true, datos: { id: data.id } };
}

export async function ordenarSistemas(ids: string[]): Promise<Resultado> {
  const yo = await perfilParaAccion("editor", "admin");
  if (!yo) return fallo("sin_permiso", "No tienes permiso para ordenar Sistemas.");
  const datos = esquemaOrden.safeParse(ids);
  if (!datos.success) return fallo("datos", "Orden no válido.");
  const supabase = await clienteServidor();
  // En una sola transacción (ordenar_sistemas, migración 1302): o se guarda el orden entero o nada (L4)
  const { error } = await supabase.rpc("ordenar_sistemas", { p_ids: datos.data });
  if (error) return fallo(error.message.includes("lista_incompleta") ? "datos" : "error", error.message.includes("lista_incompleta") ? "La lista ha cambiado: recarga la página y vuelve a ordenar." : "No se ha podido guardar el orden.");
  await clienteAdmin().from("auditoria").insert({ quien: yo.id, accion: "sistemas_orden", objeto: "sistemas", despues: { ids: datos.data } });
  refrescar();
  return { ok: true, datos: undefined };
}

export async function publicarSistema(id: string, publicar: boolean): Promise<Resultado> {
  const yo = await perfilParaAccion("editor", "admin");
  if (!yo) return fallo("sin_permiso", "No tienes permiso para publicar Sistemas.");
  if (!z.uuid().safeParse(id).success) return fallo("datos", "Sistema no válido.");
  const supabase = await clienteServidor();
  if (publicar) {
    const { data } = await supabase.from("sistemas").select("guia").eq("id", id).maybeSingle();
    const pasos = ((data?.guia ?? {}) as { pasos?: unknown[] }).pasos ?? [];
    if (!pasos.length) return fallo("sin_guia", "Para publicarlo, añade al menos un paso a su guía.");
  }
  const { error } = await supabase.from("sistemas").update({ estado: publicar ? "publicada" : "borrador" }).eq("id", id);
  if (error) return fallo("error", "No se ha podido cambiar el estado.");
  await clienteAdmin().from("auditoria").insert({ quien: yo.id, accion: publicar ? "sistema_publicado" : "sistema_borrador", objeto: `sistema:${id}` });
  refrescar();
  return { ok: true, datos: undefined };
}

// «Ya lo invité» (Cristian, 1 nov): el admin invitó a mano al alumno a GitHub → github_estado = invitado y sale de la
// lista «Esperan acceso a GitHub». Solo el admin (proteger_perfil deja al admin cambiar github_estado)
export async function marcarInvitadoGithub(alumnoId: string): Promise<Resultado> {
  const yo = await perfilParaAccion("admin");
  if (!yo) return fallo("sin_permiso", "Solo el admin marca las invitaciones de GitHub.");
  if (!z.uuid().safeParse(alumnoId).success) return fallo("datos", "Alumno no válido.");
  const supabase = await clienteServidor();
  const { data, error } = await supabase.from("perfiles").update({ github_estado: "invitado" }).eq("id", alumnoId).eq("github_estado", "sin_pedir").select("id");
  if (error || !data?.length) return fallo("error", "No se ha podido marcar como invitado.");
  await clienteAdmin().from("auditoria").insert({ quien: yo.id, accion: "github_invitado", objeto: `perfil:${alumnoId}` });
  revalidatePath("/admin/sistemas");
  return { ok: true, datos: undefined };
}

// «Ir al repo» (plan §8.6e): suma 1 a sistemas.aperturas. La función solo cuenta al completo con acceso y en
// sistemas publicados (el equipo no cuenta); el alumno no escribe en sistemas.
export async function contarApertura(slug: string): Promise<void> {
  if (typeof slug !== "string" || !/^[a-z0-9-]{1,80}$/.test(slug)) return;
  const yo = await perfilParaAccion("alumno");
  if (!yo) return;
  const supabase = await clienteServidor();
  await supabase.rpc("contar_apertura_sistema", { p_slug: slug });
}
