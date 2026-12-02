// Popup de sanción (Cristian, 2 dic; Frontend/maquetas/popup-sancion.html): el primero de todos los popups. Sale en
// cada página hasta que el alumno pulsa «Entendido».
import { usuarioActual } from "@/lib/dal";
import { leerSancionPendiente } from "@/lib/datos/sancion";
import { SancionModal } from "./SancionModal";

export async function Sancion() {
  const yo = await usuarioActual();
  if (!yo || yo.rol !== "alumno") return null;
  const s = await leerSancionPendiente(yo.id);
  return s ? <SancionModal sancion={s} nombre={yo.nombre.trim().split(/\s+/)[0] ?? ""} /> : null;
}
