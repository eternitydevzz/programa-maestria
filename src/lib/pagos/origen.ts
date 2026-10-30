// Las rutas POST que no son Server Actions comprueban que la petición viene del propio dominio (plan técnico §9)
import "server-only";
import { entorno } from "@/lib/entorno";

export function mismoOrigen(req: Request): boolean {
  const origen = req.headers.get("origin");
  if (!origen) return false;
  const propio = new URL(entorno().SITE_URL).origin;
  const peticion = new URL(req.url).origin;
  return origen === propio || origen === peticion;
}
