// Lectura de la Biblioteca (Fase 6 · A3b). Es igual para los dos planes (§7.20: la ven entera el Club y el completo),
// así que va con la caché remota ('use cache: remote', compartida por todas las instancias: antes, en memoria, cada
// instancia nueva tardaba 825 ms en leerla), leída con la clave del servidor. La caducan el panel (cacheTag 'contenido')
// y la Action de la Biblioteca al importar (cacheTag 'biblioteca' → GET /api/cron/biblioteca); si no, cada hora. Quién puede verla lo decide la página: con sesión y acceso (el layout ya corta a pausados y vencidos).
// Los PDF no salen de aquí: /api/recursos/[slug] comprueba el acceso y da una URL firmada de 60 s.
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { entorno } from "@/lib/entorno";
import { clienteAdmin } from "@/lib/supabase/admin";
import type { TipoRecurso } from "./biblioteca";

// Para el índice: lo justo para cada tarjeta (las guías rápidas llevan secciones largas: no se traen aquí)
export type RecursoTarjeta = {
  tipo: TipoRecurso; slug: string; titulo: string; tema: string | null; d: string | null;
  pasos: string[] | null; youtube: string | null; img: string | null; color: string | null; prompts: { t: string; c: string }[] | null;
  portada: string | null; orden: number | null;
  // Lo que pinta cada tarjeta en la copia de la original (Cristian, 3 nov)
  pags: number | null; url: string | null; para: string | null; repo: string | null; licencia: string | null; estrellas: number | string | null;
  min: number | null; cmds: { donde: string; c: string }[] | null;
};

export async function leerBiblioteca(): Promise<RecursoTarjeta[]> {
  "use cache: remote";
  cacheLife("hours"); // sin el aviso de la Action (o si falla), se renueva sola cada hora
  cacheTag("contenido", "biblioteca");
  const { data, error } = await clienteAdmin().from("recursos")
    .select("tipo, slug, titulo, tema, d:datos->>d, pasos:datos->pasos, youtube:datos->>youtube, img:datos->>img, color:datos->>color, prompts:datos->prompts, portada:datos->>portada, orden:datos->orden, pags:datos->pags, url:datos->>url, para:datos->>para, repo:datos->>repo, licencia:datos->>licencia, estrellas:datos->estrellas, min:datos->min, cmds:datos->cmds")
    .order("titulo").limit(2000);
  // Un fallo no se guarda en la caché: mejor un error ahora que una Biblioteca vacía para siempre
  if (error) throw new Error(`No se pudo leer la Biblioteca: ${error.message}`);
  // En el orden de la Biblioteca dentro de cada sección (la fila sin orden, al final)
  return (data as RecursoTarjeta[]).sort((a, b) => (a.orden ?? 1e9) - (b.orden ?? 1e9));
}

export type Recurso = { tipo: TipoRecurso; slug: string; titulo: string; tema: string | null; datos: Record<string, unknown> };

export async function leerRecurso(slug: string): Promise<Recurso | null> {
  "use cache: remote";
  cacheLife("hours"); // sin el aviso de la Action (o si falla), se renueva sola cada hora
  cacheTag("contenido", "biblioteca");
  const { data, error } = await clienteAdmin().from("recursos").select("tipo, slug, titulo, tema, datos").eq("slug", slug).maybeSingle();
  if (error) throw new Error(`No se pudo leer el recurso: ${error.message}`);
  return data as Recurso | null;
}

// Portada pública de una guía (bucket «portadas», que es público): la dirección no cambia y se puede cachear
export const urlPortada = (ruta: string | null | undefined) =>
  ruta ? `${entorno().SUPABASE_URL}/storage/v1/object/public/portadas/${ruta}` : null;
