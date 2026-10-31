import type { Metadata } from "next";
import { Suspense } from "react";
import { Sistemas, type FilaSistemaPanel } from "@/components/panel/Sistemas";
import { exigirRol } from "@/lib/dal";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Sistemas" };

// Editor y admin (plan §8 «Permisos»). Con la sesión: RLS «editor y admin escriben» (y leen todo, también los borradores)
async function Contenido() {
  await exigirRol("editor", "admin");
  const supabase = await clienteServidor();
  const { data } = await supabase.from("sistemas")
    .select("id, slug, titulo, resumen, nivel, plataforma, tiempo_instalacion, stack, repo_nombre, guia, estado, orden, aperturas").order("orden");
  return <Sistemas lista={(data ?? []) as FilaSistemaPanel[]} />;
}

export default function PaginaSistemas() {
  return (
    <>
      <div className="titulo-sec primero">
        <div>
          <span className="mono">Panel</span>
          <h2>Sistemas</h2>
        </div>
      </div>
      <Suspense fallback={<p className="cargando">Cargando los sistemas…</p>}>
        <Contenido />
      </Suspense>
    </>
  );
}
