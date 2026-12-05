import type { Metadata } from "next";
import { PortadaD } from "@/components/ui/PortadaD";
import { Suspense } from "react";
import { Tests, type TestPanel } from "@/components/panel/Tests";
import { exigirRol } from "@/lib/dal";
import { catalogoDe } from "@/lib/datos/comun";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Tests" };

// Panel → Tests (Cristian, 3 nov): los tests de módulo y de nivel, con sus preguntas y la respuesta correcta (solo el
// equipo lee la tabla tests: RLS). Editor y admin.
async function Contenido() {
  const yo = await exigirRol("editor", "admin");
  const supabase = await clienteServidor();
  const [{ data }, { modulos }] = await Promise.all([
    supabase.from("tests").select("id, titulo, modulo_id, nivel, preguntas, estado, actualizado_en").order("actualizado_en", { ascending: false }),
    catalogoDe(yo),
  ]);
  const opciones = modulos.filter((m) => !m.es_bonus).map((m) => ({ id: m.id, titulo: m.titulo }));
  return <Tests lista={(data ?? []) as TestPanel[]} modulos={opciones} />;
}

export default function PaginaTests() {
  return (
    <>
      <PortadaD etiqueta="Panel" titulo="Tests" texto="Se aprueban con el 80 %. Los de módulo suman puntos una vez; los de nivel suben de nivel al instante." />
      <Suspense fallback={<p className="cargando">Cargando tests…</p>}>
        <Contenido />
      </Suspense>
    </>
  );
}
