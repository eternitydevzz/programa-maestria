import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Carreras } from "@/components/carreras/Carreras";
import type { EstadoCarreras } from "@/lib/carreras/juego";
import { exigirSesion } from "@/lib/dal";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Carreras" };

// Carreras (mejora 17). carrera_estado() decide si puede verla (sección abierta para su plan; oculta, solo el equipo y
// las cuentas de prueba): si no, la página no existe para él
async function Contenido() {
  await exigirSesion("/carreras");
  const { data, error } = await (await clienteServidor()).rpc("carrera_estado");
  if (error) throw new Error(`No se pudo leer Carreras: ${error.message}`);
  if (!data) notFound();
  return <Carreras estado={data as EstadoCarreras} />;
}

export default function PaginaCarreras() {
  return (
    <Suspense fallback={<p className="cargando">Preparando la pista…</p>}>
      <Contenido />
    </Suspense>
  );
}
