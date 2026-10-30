import type { Metadata } from "next";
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
      <div className="titulo-sec primero">
        <div>
          <span className="mono">Avisos</span>
          <h2>Notificaciones</h2>
        </div>
      </div>
      <section className="glass notif-pagina">
        <Suspense fallback={<p className="cargando">Cargando tus avisos…</p>}>
          <Contenido />
        </Suspense>
      </section>
    </>
  );
}
