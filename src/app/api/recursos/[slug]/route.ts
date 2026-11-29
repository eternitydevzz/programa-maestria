// Descargar el PDF de una guía de la Biblioteca (Fase 6 · A3b): con sesión y acceso (los dos planes, §7.20). RLS de
// «recursos» solo da la fila con acceso; con ella, el servidor crea una URL firmada de 60 s y redirige.
import { tieneAcceso, usuarioActual } from "@/lib/dal";
import { bloqueadoPorOnboarding } from "@/lib/datos/onboarding";
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";

export async function GET(_: Request, ctx: RouteContext<"/api/recursos/[slug]">): Promise<Response> {
  const { slug } = await ctx.params;
  if (!/^[a-z0-9-]{1,90}$/.test(slug)) return new Response("No encontrado", { status: 404 });
  const yo = await usuarioActual();
  if (!yo) return new Response("Inicia sesión", { status: 401 });
  if (!tieneAcceso(yo)) return new Response("Tu acceso está pausado", { status: 403 });
  // Sin datos o sin contrato firmado, tampoco por URL directa (Jose, 27 nov)
  if (await bloqueadoPorOnboarding(yo)) return new Response("Firma tu contrato para descargar los recursos.", { status: 403 });
  const supabase = await clienteServidor();
  const { data: r } = await supabase.from("recursos").select("titulo, datos->>pdf").eq("slug", slug).maybeSingle();
  const pdf = (r as { pdf?: string | null } | null)?.pdf;
  if (!r || !pdf) return new Response("No encontrado", { status: 404 });
  const nombre = `${slug}.pdf`;
  const { data, error } = await clienteAdmin().storage.from("biblioteca").createSignedUrl(pdf, 60, { download: nombre });
  if (error || !data) return new Response("No se pudo preparar la descarga", { status: 500 });
  return Response.redirect(data.signedUrl, 302);
}
