"use server";
// Panel → Equipo (plan §8.7): invitar con rol (editor, revisor o admin) y quitar. El rol solo se cambia aquí. Solo admin.
// Invitar: email 3 con texto propio y un enlace de Supabase (generateLink), distinto del 1 (Cristian, 31 oct). El enlace
// es de un solo uso: va a la cola como secreto (no se guarda) y se envía al momento.
// Quitar = sin rol de equipo y sin acceso, sin borrar la cuenta (Cristian, 31 oct). Cada cambio de rol queda en auditoria.
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { encolarEmail } from "@/lib/correo/enviar";
import { perfilParaAccion } from "@/lib/dal";
import { entorno } from "@/lib/entorno";
import { clienteAdmin } from "@/lib/supabase/admin";
import * as v from "@/lib/validacion";
import { fallo, type Resultado } from "@/lib/validacion";

const ROL_TEXTO = { editor: "editor", revisor: "revisor", admin: "admin" } as const;
const esquemaInvitar = z.object({ nombre: v.nombre, email: v.email, rol: z.enum(["editor", "revisor", "admin"]) });

export async function invitarEquipo(_: unknown, form: FormData): Promise<Resultado<{ nueva: boolean }>> {
  const yo = await perfilParaAccion("admin");
  if (!yo) return fallo("sin_permiso", "Solo el admin puede invitar al equipo.");
  const datos = esquemaInvitar.safeParse({ nombre: form.get("nombre"), email: form.get("email"), rol: form.get("rol") });
  if (!datos.success) return fallo("datos", datos.error.issues[0]?.message ?? "Revisa los datos.");
  const d = datos.data;
  const admin = clienteAdmin();

  // Ya tiene cuenta (por ejemplo, un alumno): cambia su rol y queda sin plan (el equipo no tiene plan)
  const { data: existe } = await admin.from("perfiles").select("id, rol, plan, estado").eq("email", d.email).maybeSingle();
  if (existe) {
    if (existe.id === yo.id) return fallo("datos", "No puedes cambiar tu propio rol.");
    const { error: e1 } = await admin.from("perfiles").update({ rol: d.rol, plan: null, estado: "activo" }).eq("id", existe.id);
    if (e1) return fallo("error", `No se pudo cambiar el rol de ${d.email}.`);
    // Si estaba bloqueada (la quitaron del equipo antes), se desbloquea; si falla, el rol vuelve a como estaba (L3.8)
    const { error: e2 } = await admin.auth.admin.updateUserById(existe.id, { ban_duration: "none" });
    if (e2) {
      await admin.from("perfiles").update({ rol: existe.rol, plan: existe.plan, estado: existe.estado }).eq("id", existe.id);
      return fallo("error", `No se pudo activar la cuenta de ${d.email}.`);
    }
    await admin.from("auditoria").insert({ quien: yo.id, accion: "cambio_rol", objeto: `perfil:${existe.id}`, antes: { rol: existe.rol, plan: existe.plan, estado: existe.estado }, despues: { rol: d.rol } });
    revalidatePath("/admin/equipo");
    return { ok: true, datos: { nueva: false } };
  }

  const { data: enlace, error } = await admin.auth.admin.generateLink({ type: "invite", email: d.email, options: { data: { nombre: d.nombre } } });
  if (error || !enlace.user) return fallo("error", `No se pudo crear la cuenta de ${d.email}.`);
  const { error: errPerfil } = await admin.from("perfiles").insert({
    id: enlace.user.id, nombre: d.nombre, email: d.email, rol: d.rol, plan: null, origen: "manual", es_prueba: v.esCorreoDePrueba(d.email),
  });
  if (errPerfil) {
    await admin.auth.admin.deleteUser(enlace.user.id);
    return fallo("error", `No se pudo crear el perfil de ${d.email}.`);
  }
  const url = `${entorno().SITE_URL}/auth/confirmar?token_hash=${encodeURIComponent(enlace.properties.hashed_token)}&type=invite`;
  await encolarEmail(3, d.email, `3:${enlace.user.id}`, { nombre: d.nombre, rol: ROL_TEXTO[d.rol] }, true, { enlace: url });
  await admin.from("auditoria").insert({ quien: yo.id, accion: "cambio_rol", objeto: `perfil:${enlace.user.id}`, antes: null, despues: { rol: d.rol, invitado: true } });
  revalidatePath("/admin/equipo");
  return { ok: true, datos: { nueva: true } };
}

// Quitar: rol alumno (la tabla exige plan a todo alumno: Club) en estado «baja» y la cuenta bloqueada en Auth
export async function quitarEquipo(id: string): Promise<Resultado> {
  const yo = await perfilParaAccion("admin");
  if (!yo) return fallo("sin_permiso", "Solo el admin puede quitar a alguien del equipo.");
  if (!z.uuid().safeParse(id).success) return fallo("datos", "Persona no válida.");
  if (id === yo.id) return fallo("datos", "No puedes quitarte a ti mismo.");
  const admin = clienteAdmin();
  const { data: p } = await admin.from("perfiles").select("rol, plan, estado").eq("id", id).maybeSingle();
  if (!p || p.rol === "alumno") return fallo("no_existe", "Esa persona no es del equipo.");
  if (p.rol === "admin") {
    const { count } = await admin.from("perfiles").select("id", { count: "exact", head: true }).eq("rol", "admin").neq("estado", "baja");
    if ((count ?? 0) <= 1) return fallo("datos", "No se puede quitar al último admin.");
  }
  const { error } = await admin.from("perfiles").update({ rol: "alumno", plan: "membresia", estado: "baja" }).eq("id", id);
  if (error) return fallo("error", "No se ha podido quitar.");
  await admin.auth.admin.updateUserById(id, { ban_duration: "876000h" });   // no vuelve a entrar (≈ 100 años)
  await admin.from("auditoria").insert({ quien: yo.id, accion: "cambio_rol", objeto: `perfil:${id}`, antes: p, despues: { rol: "alumno", estado: "baja", quitado: true } });
  revalidatePath("/admin/equipo");
  return { ok: true, datos: undefined };
}
