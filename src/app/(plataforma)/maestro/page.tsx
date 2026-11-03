import type { Metadata } from "next";
import { CANDADOS, SoloCompleto } from "@/components/planes/SoloCompleto";
import { accesoSeccion } from "@/lib/datos/secciones";
import { Suspense } from "react";
import { Maestro } from "@/components/maestro/Maestro";
import { exigirSesion } from "@/lib/dal";
import { catalogoDe } from "@/lib/datos/comun";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Maestro" };

// Con datos reales (Fase 6 · A3a): el nombre del alumno, los módulos y clases de su plan y sus usos de IA de hoy
async function Contenido({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const yo = await exigirSesion("/maestro");
  if ((await accesoSeccion(yo, "maestro")) === "candado") return <SoloCompleto {...CANDADOS.maestro} />;
  const p = (await searchParams).p;
  const supabase = await clienteServidor();
  const [{ modulos, clases }, { data: usos }] = await Promise.all([catalogoDe(yo), supabase.rpc("usos_maestro_hoy")]);
  const club = yo.plan === "membresia";
  const u = (usos as { usados: number; limite: number }[] | null)?.[0] ?? { usados: 0, limite: 0 };
  return (
    <Maestro
      nombre={yo.nombre.split(" ")[0]}
      club={club}
      modulos={modulos.filter((m) => !m.es_bonus).length}
      clases={clases.filter((c) => !(club && c.solo_completo)).length}
      usos={{ quedan: Math.max(0, u.limite - u.usados), limite: u.limite }}
      pregunta={typeof p === "string" ? p.slice(0, 500) : ""}
      refs={modulos.map((m) => ({ codigo: m.codigo, titulo: m.titulo, slug: m.slug }))}
    />
  );
}

export default function PaginaMaestro({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  return (
    <Suspense fallback={<p className="cargando">Abriendo Maestro…</p>}>
      <Contenido searchParams={searchParams} />
    </Suspense>
  );
}
