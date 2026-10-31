// Foto de perfil (Fase 2, §16): el bucket es privado; se enseña con una URL firmada de 1 hora. La usan el Perfil y la cabecera.
import "server-only";
import type { Perfil } from "@/lib/dal";
import { clienteAdmin } from "@/lib/supabase/admin";

export async function urlFoto(yo: Pick<Perfil, "id" | "foto_url">): Promise<string | null> {
  // Solo su carpeta: foto_url lo puede escribir el alumno, así no puede apuntar a la foto de otro
  const propia = yo.foto_url?.startsWith(`${yo.id}/`) ? yo.foto_url : null;
  if (!propia) return null;
  const { data } = await clienteAdmin().storage.from("fotos-perfil").createSignedUrl(propia, 3600);
  return data?.signedUrl ?? null;
}
