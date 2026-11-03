// El saludo del hero de Inicio con su nivel: «Hola, Ana · Maga» (antes de 300 puntos, solo «Hola, Ana»). La tarjeta
// «01 · Tu nivel» de la versión anterior de Inicio se quitó en la auditoría (3 nov): Inicio D no la usa.
import { usuarioActual } from "@/lib/dal";
import { leerMisNiveles } from "@/lib/datos/niveles";

export async function SaludoNivel() {
  const yo = await usuarioActual();
  if (!yo) return null;
  const nombre = yo.nombre.split(" ")[0];
  if (yo.rol !== "alumno") return <span className="mono">Hola, {nombre}</span>;
  const { nivel } = await leerMisNiveles(yo);
  return <span className="mono">Hola, {nombre}{nivel?.nombre ? ` · ${nivel.nombre}` : ""}</span>;
}
