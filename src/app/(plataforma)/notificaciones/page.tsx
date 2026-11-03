import type { Metadata } from "next";
import { PortadaD } from "@/components/ui/PortadaD";
import { Suspense } from "react";
import { ListaNotificaciones } from "@/components/notificaciones/ListaNotificaciones";
import { exigirSesion } from "@/lib/dal";
import { leerNotificaciones } from "@/lib/datos/notificaciones";

export const metadata: Metadata = { title: "Notificaciones" };

// Página completa de avisos (plan §7.13): los últimos 100, con su sesión (cada uno solo los suyos)
async function Contenido() {
  await exigirSesion("/notificaciones");
  const { lista } = await leerNotificaciones(100);
  return <ListaNotificaciones lista={lista} />;
}

export default function PaginaNotificaciones() {
  return (
    <>
      <PortadaD etiqueta="Avisos" titulo="Tus" resalta="notificaciones" texto="Módulos nuevos, entregables revisados y el resto de avisos del programa." />
      <section className="glass notif-pagina">
        <Suspense fallback={<p className="cargando">Cargando tus avisos…</p>}>
          <Contenido />
        </Suspense>
      </section>
    </>
  );
}
