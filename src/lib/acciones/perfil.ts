"use server";
// Foto de perfil: la sube y la lee solo el servidor (bucket privado fotos-perfil, nombre aleatorio por subida)
import { randomUUID } from "node:crypto";
import { refresh, revalidatePath } from "next/cache";
import { perfilParaAccion, tieneAcceso } from "@/lib/dal";
import { prepararFoto } from "@/lib/fotos";
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";
import { fallo, type Resultado } from "@/lib/validacion";

export async function subirFoto(_previo: Resultado | null, form: FormData): Promise<Resultado> {
  const yo = await perfilParaAccion();
  if (!yo || !tieneAcceso(yo)) return fallo("sin_sesion", "Inicia sesión para cambiar tu foto.");
  const archivo = form.get("foto");
  if (!(archivo instanceof File)) return fallo("datos", "Elige una foto.");
  const lista = await prepararFoto(new Uint8Array(await archivo.arrayBuffer()));
  if (!lista.ok) return fallo("datos", lista.mensaje);

  const ruta = `${yo.id}/${randomUUID()}.webp`;
  const admin = clienteAdmin();
  const { error: e1 } = await admin.storage.from("fotos-perfil").upload(ruta, lista.webp, { contentType: "image/webp" });
  if (e1) return fallo("error", "No hemos podido guardar tu foto. Inténtalo de nuevo.");
  const supabase = await clienteServidor();
  const { error: e2 } = await supabase.from("perfiles").update({ foto_url: ruta }).eq("id", yo.id);
  if (e2) {
    await admin.storage.from("fotos-perfil").remove([ruta]);
    return fallo("error", "No hemos podido guardar tu foto. Inténtalo de nuevo.");
  }
  // Solo la de su carpeta: foto_url lo puede escribir el alumno y esto borra con la clave de admin
  if (yo.foto_url?.startsWith(`${yo.id}/`) && yo.foto_url !== ruta) await admin.storage.from("fotos-perfil").remove([yo.foto_url]);
  revalidatePath("/perfil");
  // Recarga la página en la que está: la pantalla «Pon tu foto» deja pasar en cuanto hay foto (Cristian, 4 nov).
  // refresh() de next/cache, como dice la guía de Next 16 (03-api-reference/04-functions/refresh.md)
  refresh();
  return { ok: true, datos: undefined };
}
