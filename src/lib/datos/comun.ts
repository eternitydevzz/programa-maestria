// Lo común a todos (plan técnico §6): módulos, grupos y clases SIN contenido protegido, con caché del servidor
// ('use cache' + cacheTag('contenido')). Dentro de 'use cache' no se puede leer la sesión, así que se lee con la
// clave del servidor (sin cookies) y trae TODO, también lo oculto y los borradores; catalogoDe() lo filtra por el
// plan de quien mira, con la misma regla que RLS. El contenido protegido (clases_contenido, skills, archivos…) y lo
// de cada alumno no pasan por aquí: se leen con su sesión en cada petición.
// Lo invalida updateTag('contenido') en cada acción del panel.
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { filtrarCatalogo, type Catalogo, type ClaseComun, type ModuloComun } from "@/lib/contenido/catalogo";
import { tieneAcceso, type Perfil } from "@/lib/dal";
import { clienteAdmin } from "@/lib/supabase/admin";

type FilaClase = Omit<ClaseComun, "grupo" | "grupo_orden"> & { grupos: { nombre: string; orden: number } | null };

export async function leerCatalogo(): Promise<Catalogo> {
  // remote y no la de memoria: en Vercel (serverless) la de memoria no dura entre peticiones y cada página volvía a
  // pedir el catálogo a Supabase (80–150 ms; medido 1 nov). Doc de Next 16: use-cache.md, «Runtime caching»
  "use cache: remote";
  cacheLife("max");
  cacheTag("contenido");
  if (process.env.MEDIR_TIEMPOS === "1") console.log(JSON.stringify({ medir: "cache:catalogo:FALLO", filtros: "", ini: Date.now(), ms: 0 }));
  const supabase = clienteAdmin();
  const [mods, clases] = await Promise.all([
    supabase.from("modulos").select("id, slug, codigo, titulo, fase, portada, orden, es_bonus, enlace, estado, oculto, en_membresia, en_completo, proximamente").order("orden"),
    supabase.from("clases").select("id, modulo_id, num, titulo, tipo, solo_completo, orden, estado, activo, duracion_min, grupos(nombre, orden)").order("orden").limit(5000),
  ]);
  // Un fallo no se guarda en la caché: mejor un error ahora que una lista vacía para siempre
  if (mods.error || clases.error) throw new Error(`No se pudo leer el catálogo: ${mods.error?.message ?? clases.error?.message}`);
  return {
    modulos: mods.data as ModuloComun[],
    clases: (clases.data as unknown as FilaClase[]).map(({ grupos, ...c }) => ({ ...c, grupo: grupos?.nombre ?? "", grupo_orden: grupos?.orden ?? 0 })),
  };
}

export async function catalogoDe(yo: Perfil): Promise<Catalogo> {
  const ini = Date.now();
  const cat = await leerCatalogo();
  if (process.env.MEDIR_TIEMPOS === "1") console.log(JSON.stringify({ medir: "cache:catalogo", filtros: "", ini, ms: Date.now() - ini }));
  return filtrarCatalogo(cat, yo, tieneAcceso(yo));
}
