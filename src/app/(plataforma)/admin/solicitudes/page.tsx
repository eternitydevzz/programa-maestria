import type { Metadata } from "next";
import { Suspense } from "react";
import { TablaSolicitudes, type FilaSolicitud } from "@/components/panel/Solicitudes";
import { exigirRol } from "@/lib/dal";
import { miMundo } from "@/lib/datos/mundo";
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Solicitudes" };

// Solo el admin (exigirRol en la primera línea: la consulta usa la clave secreta porque solicitudes no tiene RLS de lectura)
async function Contenido() {
  await exigirRol("admin");
  const mundo = await miMundo(await clienteServidor()); // el admin real no ve las solicitudes de prueba
  const { data } = await clienteAdmin()
    .from("solicitudes")
    .select("id, nombre, email, whatsapp, creado_en, email_verificado_en")
    .eq("estado", "pendiente")
    .eq("es_prueba", mundo)
    .order("creado_en", { ascending: true }); // las más viejas primero
  return <TablaSolicitudes filas={(data ?? []) as FilaSolicitud[]} />;
}

export default function PaginaSolicitudes() {
  return (
    <>
      <div className="titulo-sec primero">
        <div>
          <span className="mono">Panel</span>
          <h2>Solicitudes</h2>
          <p className="sub">Las más viejas primero. El rol no se elige aquí: solo en Equipo.</p>
        </div>
      </div>
      <Suspense fallback={<p className="cargando">Cargando solicitudes…</p>}>
        <Contenido />
      </Suspense>
    </>
  );
}
