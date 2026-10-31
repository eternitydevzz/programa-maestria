// Celebración al subir de nivel (plan §7.3 y §7.15): al cargar cualquier página revisa su nivel (revisar_mi_nivel, D3)
// y, si tiene un certificado sin celebrar, enseña el más alto con «Descargar certificado». Sale una vez. La coloca el
// director en (plataforma)/layout.tsx (D4). No sale encima de la bienvenida: espera a que la termine.
import { tieneAcceso, usuarioActual } from "@/lib/dal";
import { leerBienvenida, leerCelebracion } from "@/lib/datos/niveles";
import { CelebracionModal } from "./CelebracionModal";

export async function Celebracion() {
  const yo = await usuarioActual();
  if (!yo || yo.rol !== "alumno" || !tieneAcceso(yo)) return null;
  const [c, b] = await Promise.all([leerCelebracion(yo), leerBienvenida(yo)]);
  if (!c || !b.vista) return null;
  const fila = b.tabla.find((n) => n.nivel === c.nivel);
  if (!fila) return null;
  return <CelebracionModal clave={c.nivel} nombre={yo.tratamiento === "femenino" ? fila.f : fila.m} codigo={c.codigo} />;
}
