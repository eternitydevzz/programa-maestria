// Subir el vídeo de una clase desde el panel (plan §5.17.3), solo editor y admin. Crea el vídeo vacío en Bunny y
// devuelve la firma TUS; el navegador sube el archivo directo a Bunny con tus-js-client (no pasa por Vercel).
// El ID se guarda después con el botón «Guardar» del editor, como cualquier otro campo de la clase.
import { z } from "zod";
import { prepararSubida } from "@/lib/bunny/cliente";
import { usuarioActual } from "@/lib/dal";
import { mismoOrigen } from "@/lib/pagos/origen";

const esquema = z.object({ titulo: z.string().trim().min(1).max(200) });
const fallo = (status: number, mensaje: string) => Response.json({ ok: false, mensaje }, { status });

export async function POST(req: Request): Promise<Response> {
  if (!mismoOrigen(req)) return fallo(403, "Petición no permitida.");
  const yo = await usuarioActual();
  if (!yo || (yo.rol !== "editor" && yo.rol !== "admin")) return fallo(404, "No encontrado.");
  const cuerpo = esquema.safeParse(await req.json().catch(() => ({})));
  if (!cuerpo.success) return fallo(400, "Falta el título del vídeo.");
  try {
    const s = await prepararSubida(cuerpo.data.titulo);
    return Response.json({ ok: true, ...s }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("bunny/subida", e instanceof Error ? e.message : e);
    return fallo(502, "Bunny no ha respondido. Prueba otra vez en un minuto.");
  }
}
