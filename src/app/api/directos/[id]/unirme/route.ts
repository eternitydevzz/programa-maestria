// «Unirme» a un directo (técnico §8.8): solo el programa completo con acceso, solo desde 10 minutos antes hasta el final.
// Guarda la respuesta del popup («¿Qué te gustaría ver?»), una por directo (el trigger suma +20 una vez) y devuelve el
// enlace de la sala, que nunca está en el HTML. Comprueba el origen (técnico §9): solo desde el propio dominio.
import { z } from "zod";
import { esClub, tieneAcceso, usuarioActual } from "@/lib/dal";
import { esquemaUnirme, ventana } from "@/lib/directos/horario";
import { mismoOrigen } from "@/lib/pagos/origen";
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";

const fallo = (status: number, codigo: string, mensaje: string) => Response.json({ ok: false, error: { codigo, mensaje } }, { status });

export async function POST(req: Request, ctx: RouteContext<"/api/directos/[id]/unirme">): Promise<Response> {
  if (!mismoOrigen(req)) return fallo(403, "origen", "Petición no permitida.");
  const yo = await usuarioActual();
  if (!yo) return fallo(401, "sin_sesion", "Inicia sesión para entrar al directo.");
  if (yo.rol !== "alumno" || !tieneAcceso(yo) || esClub(yo)) return fallo(403, "no_permitido", "Los directos están en el programa completo.");
  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success) return fallo(404, "no_existe", "Ese directo no existe.");
  const cuerpo = esquemaUnirme.safeParse(await req.json().catch(() => ({})));
  if (!cuerpo.success) return fallo(400, "datos", cuerpo.error.issues[0]?.message ?? "Revisa tu respuesta.");

  // Lo ve con su sesión (RLS: completo con acceso); el enlace, con la clave del servidor, después de comprobarlo todo
  const supabase = await clienteServidor();
  const { data: d } = await supabase.from("directos").select("id, inicio, duracion_min").eq("id", id).maybeSingle();
  if (!d) return fallo(404, "no_existe", "Ese directo no existe.");
  const v = ventana(d.inicio, d.duracion_min);
  if (v === "pronto") return fallo(409, "pronto", "La sala se abre 10 minutos antes del directo.");
  if (v === "terminado") return fallo(409, "terminado", "Este directo ya terminó. Mira la grabación cuando esté.");

  const admin = clienteAdmin();
  const [{ data: sala }, { data: cfg }] = await Promise.all([
    admin.from("directos").select("enlace_sala").eq("id", id).single(),
    admin.from("ajustes").select("valor").eq("clave", "directos").maybeSingle(),
  ]);
  const enlace = sala?.enlace_sala ?? ((cfg?.valor ?? {}) as { enlace_sala?: string | null }).enlace_sala ?? null;
  if (!enlace) return fallo(409, "sin_sala", "La sala todavía no está lista. Vuelve a intentarlo en un momento.");

  // Una asistencia por directo: si ya entró, se respeta su primera respuesta (y los +20 no se repiten)
  const { error } = await admin.from("asistencias_directo").upsert(
    { alumno_id: yo.id, directo_id: id, que_quiere_ver: cuerpo.data.que_quiere_ver },
    { onConflict: "alumno_id,directo_id", ignoreDuplicates: true },
  );
  if (error) return fallo(500, "error", "No hemos podido guardar tu respuesta. Inténtalo de nuevo.");
  return Response.json({ ok: true, datos: { enlace } });
}
