// Campanita (Fase 4): las últimas 10 y cuántas sin leer. Es una ruta GET y no una Server Action (1 nov): la campanita
// mira en cada cambio de página, y una acción pasa por la cola del router de Next y puede volver a pintar la página.
// RLS: cada uno solo las suyas.
import { estaPausado, usuarioActual } from "@/lib/dal";
import { leerNotificaciones } from "@/lib/datos/notificaciones";

const SIN_CACHE = { "Cache-Control": "private, no-store" };

export async function GET(): Promise<Response> {
  const yo = await usuarioActual();
  if (!yo) return Response.json({ ok: false, mensaje: "Inicia sesión para ver tus avisos." }, { status: 401, headers: SIN_CACHE });
  if (estaPausado(yo)) return Response.json({ ok: true, lista: [], sinLeer: 0 }, { headers: SIN_CACHE }); // pausado: vacía (L3.9)
  try {
    return Response.json({ ok: true, ...(await leerNotificaciones(10)) }, { headers: SIN_CACHE });
  } catch (e) {
    console.error(JSON.stringify({ ruta: "api/notificaciones", error: (e as Error).message }));
    return Response.json({ ok: false, mensaje: "No hemos podido cargar tus avisos." }, { status: 500, headers: SIN_CACHE });
  }
}
