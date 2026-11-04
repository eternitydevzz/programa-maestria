// Foto de perfil (Fase 2, §16): el bucket es privado; se enseña con una URL firmada de 1 hora. La usan el Perfil y la cabecera.
import "server-only";
import type { Perfil } from "@/lib/dal";
import { clienteAdmin } from "@/lib/supabase/admin";

// La foto actual de varios autores a la vez (Comunidad, Cristian 4 nov): id → URL firmada de 1 hora. Lee perfiles con la
// clave de admin (el alumno no lee perfiles ajenos) y solo devuelve la foto: nunca el email ni otros datos. Sin foto, no sale.
export async function fotosDe(ids: string[]): Promise<Record<string, string>> {
  const unicos = [...new Set(ids)].filter(Boolean);
  if (!unicos.length) return {};
  const { data: perfiles, error } = await clienteAdmin().from("perfiles").select("id, foto_url").in("id", unicos);
  if (error) {
    console.error("No se pudieron leer las fotos de la comunidad", error.message);
    return {};
  }
  return firmarPropias((perfiles ?? []) as { id: string; foto_url: string | null }[]);
}

// id → URL firmada de 1 hora, de filas que ya traen su foto_url (Panel → Alumnos, Cristian 4 nov). Solo la de su carpeta.
export async function firmarPropias(filas: { id: string; foto_url: string | null }[]): Promise<Record<string, string>> {
  const rutas = filas.filter((p) => p.foto_url?.startsWith(`${p.id}/`)).map((p) => ({ id: p.id, ruta: p.foto_url as string }));
  if (!rutas.length) return {};
  const { data } = await clienteAdmin().storage.from("fotos-perfil").createSignedUrls(rutas.map((r) => r.ruta), 3600);
  const firmada = new Map((data ?? []).filter((d) => d.signedUrl && !d.error).map((d) => [d.path, d.signedUrl]));
  return Object.fromEntries(rutas.flatMap((r) => (firmada.get(r.ruta) ? [[r.id, firmada.get(r.ruta)!]] : [])));
}

export async function urlFoto(yo: Pick<Perfil, "id" | "foto_url">): Promise<string | null> {
  // Solo su carpeta: foto_url lo puede escribir el alumno, así no puede apuntar a la foto de otro
  const propia = yo.foto_url?.startsWith(`${yo.id}/`) ? yo.foto_url : null;
  if (!propia) return null;
  const { data } = await clienteAdmin().storage.from("fotos-perfil").createSignedUrl(propia, 3600);
  return data?.signedUrl ?? null;
}
