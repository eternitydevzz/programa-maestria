"use server";
// Comunidad real (migración 202611030001): publicar, comentar, «me gusta», borrar y fijar. Con la sesión del alumno: la base
// de datos decide quién entra (RLS), pone el autor y su nombre y frena el spam; aquí se valida y se da un mensaje claro.
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { esquemaComentar, esquemaPublicar, mensajeError } from "@/lib/comunidad/comunidad";
import { estaPausado, MENSAJE_PAUSADO, perfilParaAccion, type Perfil } from "@/lib/dal";
import { esEquipo } from "@/lib/datos/secciones";
import { clienteServidor } from "@/lib/supabase/servidor";
import { fallo, type Resultado } from "@/lib/validacion";

const SIN_SESION = "Tu sesión ha caducado. Vuelve a entrar.";
const uuid = z.uuid();

async function quien(): Promise<Perfil | Resultado<never>> {
  const yo = await perfilParaAccion();
  if (!yo) return fallo("sin_sesion", SIN_SESION);
  if (estaPausado(yo)) return fallo("pausado", MENSAJE_PAUSADO);
  return yo;
}
const esFallo = (x: Perfil | Resultado<never>): x is Resultado<never> => "ok" in x;
const listo = (): Resultado => { revalidatePath("/comunidad"); return { ok: true, datos: undefined }; };

export async function publicar(entrada: { categoria: string; titulo: string; texto: string; comoEquipo: boolean }): Promise<Resultado> {
  const yo = await quien();
  if (esFallo(yo)) return yo;
  const datos = esquemaPublicar.safeParse(entrada);
  if (!datos.success) return fallo("datos", datos.error.issues[0]?.message ?? "Revisa tu publicación.");
  const equipo = esEquipo(yo);
  if (datos.data.categoria === "Anuncios" && !equipo) return fallo("solo_equipo", mensajeError("solo_equipo"));
  const { error } = await (await clienteServidor()).from("publicaciones")
    .insert({ categoria: datos.data.categoria, titulo: datos.data.titulo, texto: datos.data.texto, como_equipo: equipo && datos.data.comoEquipo });
  if (error) return fallo("error", mensajeError(error.message));
  return listo();
}

export async function comentar(entrada: { publicacionId: string; texto: string; comoEquipo: boolean }): Promise<Resultado> {
  const yo = await quien();
  if (esFallo(yo)) return yo;
  const datos = esquemaComentar.safeParse(entrada);
  if (!datos.success) return fallo("datos", datos.error.issues[0]?.message ?? "Revisa tu comentario.");
  const { error } = await (await clienteServidor()).from("comentarios")
    .insert({ publicacion_id: datos.data.publicacionId, texto: datos.data.texto, como_equipo: esEquipo(yo) && datos.data.comoEquipo });
  if (error) return fallo("error", mensajeError(error.message));
  return listo();
}

export async function alternarMeGusta(publicacionId: string, quiero: boolean): Promise<Resultado> {
  const yo = await quien();
  if (esFallo(yo)) return yo;
  if (!uuid.safeParse(publicacionId).success) return fallo("datos", "Publicación no válida.");
  const supabase = await clienteServidor();
  const { error } = quiero
    ? await supabase.from("me_gusta").upsert({ publicacion_id: publicacionId, alumno_id: yo.id }, { onConflict: "publicacion_id,alumno_id", ignoreDuplicates: true })
    : await supabase.from("me_gusta").delete().eq("publicacion_id", publicacionId).eq("alumno_id", yo.id);
  if (error) return fallo("error", mensajeError(error.message));
  return listo();
}

// Borrar: la base de datos solo deja borrar lo propio (o todo, al equipo); si no borró nada, se dice
async function borrar(tabla: "publicaciones" | "comentarios", id: string): Promise<Resultado> {
  const yo = await quien();
  if (esFallo(yo)) return yo;
  if (!uuid.safeParse(id).success) return fallo("datos", "No válido.");
  const { data, error } = await (await clienteServidor()).from(tabla).delete().eq("id", id).select("id");
  if (error) return fallo("error", mensajeError(error.message));
  if (!data?.length) return fallo("sin_permiso", "Solo puedes borrar lo que has escrito tú.");
  return listo();
}
export async function borrarPublicacion(id: string): Promise<Resultado> { return borrar("publicaciones", id); }
export async function borrarComentario(id: string): Promise<Resultado> { return borrar("comentarios", id); }

export async function fijarPublicacion(id: string, fijada: boolean): Promise<Resultado> {
  const yo = await perfilParaAccion("editor", "revisor", "admin");
  if (!yo) return fallo("sin_permiso", "Solo el equipo fija publicaciones.");
  if (!uuid.safeParse(id).success) return fallo("datos", "No válido.");
  const { error } = await (await clienteServidor()).from("publicaciones").update({ fijada }).eq("id", id);
  if (error) return fallo("error", mensajeError(error.message));
  return listo();
}
