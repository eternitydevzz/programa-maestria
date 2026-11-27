// Descargar un archivo de una clase (plan técnico §3.7): RLS solo devuelve la fila si clase_visible(); con ella,
// el servidor crea una URL firmada de 60 s y redirige. Un archivo de un módulo cerrado da 404.
import { z } from "zod";
import { usuarioActual } from "@/lib/dal";
import { bloqueadoPorOnboarding } from "@/lib/datos/onboarding";
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";

export async function GET(_: Request, ctx: RouteContext<"/api/archivos/[id]">): Promise<Response> {
  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success) return new Response("No encontrado", { status: 404 });
  const yo = await usuarioActual();
  if (!yo) return new Response("Inicia sesión", { status: 401 });
  // Sin datos o sin contrato firmado, tampoco por URL directa (Jose, 27 nov)
  if (await bloqueadoPorOnboarding(yo)) return new Response("Firma tu contrato para descargar los archivos.", { status: 403 });
  const supabase = await clienteServidor();
  const { data: archivo } = await supabase.from("archivos").select("ruta, nombre").eq("id", id).maybeSingle();
  if (!archivo) return new Response("No encontrado", { status: 404 });
  const { data, error } = await clienteAdmin().storage.from("archivos-clase").createSignedUrl(archivo.ruta, 60, { download: archivo.nombre });
  if (error || !data) return new Response("No se pudo preparar la descarga", { status: 500 });
  return Response.redirect(data.signedUrl, 302);
}
