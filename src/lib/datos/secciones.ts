// Ajustes de las secciones del menú para cualquier persona con sesión. ajustes solo lo lee el equipo (RLS), así que se
// lee con la clave de servidor: no tiene nada privado (qué secciones se ven y para qué plan).
import "server-only";
import { notFound } from "next/navigation";
import { cache } from "react";
import type { Perfil } from "@/lib/dal";
import { accesoA, leerAjustes, type Acceso, type AjustesSecciones, type Seccion } from "@/lib/secciones/secciones";
import { clienteAdmin } from "@/lib/supabase/admin";

export const leerSecciones = cache(async (): Promise<AjustesSecciones> => {
  const { data } = await clienteAdmin().from("ajustes").select("valor").eq("clave", "secciones").maybeSingle();
  return leerAjustes(data?.valor);
});

export const esEquipo = (yo: Perfil) => yo.rol === "editor" || yo.rol === "admin" || yo.rol === "revisor";

// Para cada página: «no existe» (oculta o no es de su plan) → 404; candado → la página pinta su candado de subir de plan
export async function accesoSeccion(yo: Perfil, s: Seccion): Promise<Exclude<Acceso, "no_existe">> {
  const acceso = accesoA((await leerSecciones())[s], yo.plan, esEquipo(yo));
  if (acceso === "no_existe") notFound();
  return acceso;
}
