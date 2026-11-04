"use server";
// Comunidad real (migración 202611030001): publicar, comentar, «me gusta», borrar y fijar. Con la sesión del alumno: la base
// de datos decide quién entra (RLS), pone el autor y su nombre y frena el spam; aquí se valida y se da un mensaje claro.
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { esquemaComentar, esquemaPublicar, MAX_IMAGENES, mensajeError } from "@/lib/comunidad/comunidad";
import { estaPausado, MENSAJE_PAUSADO, perfilParaAccion, type Perfil } from "@/lib/dal";
import { esEquipo } from "@/lib/datos/secciones";
import { prepararImagen } from "@/lib/fotos";
import { clienteAdmin } from "@/lib/supabase/admin";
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

// Imágenes adjuntas (Cristian, 4 nov): llegan en un FormData («imagenes»), ya reducidas en el navegador; aquí se
// comprueban de verdad (prepararImagen) y se suben con la clave de admin a «comunidad/<mi id>/<aleatorio>.webp». El bucket
// es privado y el alumno no tiene permiso sobre él: solo el servidor sube, firma y borra.
async function subirImagenes(yo: Perfil, archivos: FormData | undefined): Promise<{ ok: true; rutas: string[] } | Resultado<never>> {
  const lista = (archivos?.getAll("imagenes") ?? []).filter((a): a is File => a instanceof File && a.size > 0);
  if (lista.length > MAX_IMAGENES) return fallo("datos", `Como mucho ${MAX_IMAGENES} imágenes.`);
  const listas: Buffer[] = [];
  for (const a of lista) {
    const r = await prepararImagen(new Uint8Array(await a.arrayBuffer()));
    if (!r.ok) return fallo("datos", r.mensaje);
    listas.push(r.webp);
  }
  const admin = clienteAdmin();
  const rutas: string[] = [];
  for (const webp of listas) {
    const ruta = `${yo.id}/${crypto.randomUUID()}.webp`;
    const { error } = await admin.storage.from("comunidad").upload(ruta, webp, { contentType: "image/webp" });
    if (error) {
      await borrarImagenes(rutas);
      return fallo("error", "No hemos podido subir las imágenes. Inténtalo de nuevo.");
    }
    rutas.push(ruta);
  }
  return { ok: true, rutas };
}
async function borrarImagenes(rutas: string[]) {
  if (!rutas.length) return;
  const { error } = await clienteAdmin().storage.from("comunidad").remove(rutas);
  if (error) console.error("No se pudieron borrar imágenes de la comunidad", error.message);
}

export async function publicar(
  entrada: { categoria: string; titulo: string; texto: string; comoEquipo: boolean; claseId?: string | null; enlace?: string | null },
  archivos?: FormData,
): Promise<Resultado> {
  const yo = await quien();
  if (esFallo(yo)) return yo;
  const datos = esquemaPublicar.safeParse(entrada);
  if (!datos.success) return fallo("datos", datos.error.issues[0]?.message ?? "Revisa tu publicación.");
  const equipo = esEquipo(yo);
  if (datos.data.categoria === "Anuncios" && !equipo) return fallo("solo_equipo", mensajeError("solo_equipo"));
  const subidas = await subirImagenes(yo, archivos);
  if (!("rutas" in subidas)) return subidas;
  const { error } = await (await clienteServidor()).from("publicaciones").insert({
    categoria: datos.data.categoria, titulo: datos.data.titulo, texto: datos.data.texto, como_equipo: equipo && datos.data.comoEquipo,
    imagenes: subidas.rutas, clase_id: datos.data.claseId, enlace: datos.data.enlace,
  });
  if (error) {
    await borrarImagenes(subidas.rutas);   // si la base de datos dice que no (spam, permisos), no se quedan huérfanas
    return fallo("error", mensajeError(error.message));
  }
  return listo();
}

export async function comentar(
  entrada: { publicacionId: string; texto: string; comoEquipo: boolean; claseId?: string | null; enlace?: string | null },
  archivos?: FormData,
): Promise<Resultado> {
  const yo = await quien();
  if (esFallo(yo)) return yo;
  const imagenes = (archivos?.getAll("imagenes") ?? []).filter((a) => a instanceof File && a.size > 0).length;
  const datos = esquemaComentar.safeParse({ ...entrada, imagenes: Math.min(imagenes, MAX_IMAGENES + 1) });
  if (!datos.success) return fallo("datos", datos.error.issues[0]?.message ?? "Revisa tu comentario.");
  const subidas = await subirImagenes(yo, archivos);
  if (!("rutas" in subidas)) return subidas;
  const { error } = await (await clienteServidor()).from("comentarios").insert({
    publicacion_id: datos.data.publicacionId, texto: datos.data.texto, como_equipo: esEquipo(yo) && datos.data.comoEquipo,
    imagenes: subidas.rutas, clase_id: datos.data.claseId, enlace: datos.data.enlace,
  });
  if (error) {
    await borrarImagenes(subidas.rutas);
    return fallo("error", mensajeError(error.message));
  }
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

// Borrar: la base de datos solo deja borrar lo propio (o todo, al equipo); si no borró nada, se dice. Después se borran
// sus imágenes del bucket (las de la publicación y las de sus comentarios, que se van con ella).
async function borrar(tabla: "publicaciones" | "comentarios", id: string): Promise<Resultado> {
  const yo = await quien();
  if (esFallo(yo)) return yo;
  if (!uuid.safeParse(id).success) return fallo("datos", "No válido.");
  const supabase = await clienteServidor();
  const deComentarios = tabla === "publicaciones"
    ? ((await supabase.from("comentarios").select("imagenes").eq("publicacion_id", id)).data ?? []).flatMap((c) => c.imagenes as string[])
    : [];
  const { data, error } = await supabase.from(tabla).delete().eq("id", id).select("imagenes");
  if (error) return fallo("error", mensajeError(error.message));
  if (!data?.length) return fallo("sin_permiso", "Solo puedes borrar lo que has escrito tú.");
  await borrarImagenes([...data.flatMap((f) => f.imagenes as string[]), ...deComentarios]);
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
