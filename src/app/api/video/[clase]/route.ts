// Reproductor de una clase (plan §5.17.3): devuelve la URL del iframe de Bunny firmada para 5 minutos.
// La fila de «clases_contenido» solo llega si la clase es visible para quien pregunta (RLS con clase_visible),
// así que el candado del drip y el de plan valen también aquí. La clave del token nunca sale del servidor.
import { z } from "zod";
import { embedFirmado } from "@/lib/bunny/cliente";
import { tieneAcceso, usuarioActual } from "@/lib/dal";
import { bloqueadoPorOnboarding } from "@/lib/datos/onboarding";
import { clienteServidor } from "@/lib/supabase/servidor";

const SIN_CACHE = { "Cache-Control": "private, no-store" };
const fallo = (status: number, mensaje: string) => Response.json({ ok: false, mensaje }, { status, headers: SIN_CACHE });

export async function GET(_: Request, ctx: RouteContext<"/api/video/[clase]">): Promise<Response> {
  const { clase } = await ctx.params;
  if (!z.uuid().safeParse(clase).success) return fallo(404, "Esa clase no existe.");
  const yo = await usuarioActual();
  if (!yo) return fallo(401, "Inicia sesión para ver el vídeo.");
  if (!tieneAcceso(yo)) return fallo(403, "Tu acceso está pausado.");
  // Sin datos o sin contrato firmado, tampoco por URL directa (Jose, 27 nov)
  if (await bloqueadoPorOnboarding(yo)) return fallo(403, "Firma tu contrato para ver las clases.");

  const supabase = await clienteServidor();
  const { data } = await supabase.from("clases_contenido").select("bunny_video_id").eq("clase_id", clase).maybeSingle();
  const videoId = data?.bunny_video_id?.trim();
  if (!videoId) return fallo(404, "Esta clase todavía no tiene vídeo.");

  const firmado = embedFirmado(videoId);
  if (!firmado) return fallo(503, "El vídeo no está disponible ahora mismo.");
  return Response.json({ ok: true, url: firmado.url, expira: firmado.expira }, { headers: SIN_CACHE });
}
