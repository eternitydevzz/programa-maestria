"use server";
// «Ver como alumno» del equipo (Fase 3 · entrega 4, plan §8.4): guarda o quita la simulación (plan, semana N y «Ver
// borradores») en una cookie. Solo editor y admin; no toca ningún dato. Al cambiarla, Next vuelve a pintar la página
// con la cookie nueva (doc. de Next: cookies en Server Actions).
import { cookies } from "next/headers";
import { COOKIE_SIMULAR, esquemaSimulacion, type Simulacion } from "@/lib/contenido/simular";
import { perfilParaAccion } from "@/lib/dal";
import { fallo, type Resultado } from "@/lib/validacion";

export async function simularSemana(s: Simulacion | null): Promise<Resultado> {
  const yo = await perfilParaAccion("editor", "admin");
  if (!yo) return fallo("sin_permiso", "Solo el equipo puede ver la plataforma como un alumno.");
  const almacen = await cookies();
  if (s === null) {
    almacen.delete(COOKIE_SIMULAR);
    return { ok: true, datos: undefined };
  }
  const datos = esquemaSimulacion.safeParse(s);
  if (!datos.success) return fallo("datos", "Elige el plan y una semana entre 1 y 60.");
  almacen.set(COOKIE_SIMULAR, JSON.stringify(datos.data), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 8,
  });
  return { ok: true, datos: undefined };
}
