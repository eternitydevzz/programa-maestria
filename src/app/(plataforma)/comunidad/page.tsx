import type { Metadata } from "next";
import { CANDADOS, SoloCompleto } from "@/components/planes/SoloCompleto";
import { accesoSeccion, esEquipo } from "@/lib/datos/secciones";
import { Suspense } from "react";
import { Avatar, Feed } from "@/components/comunidad/Feed";
import { iniciales } from "@/lib/comunidad/comunidad";
import { leerCabecera, leerComunidad } from "@/lib/datos/comunidad";
import { exigirSesion } from "@/lib/dal";
import type { Autor } from "@/lib/demo";

export const metadata: Metadata = { title: "Comunidad" };

// Comunidad premium (maqueta comunidad-d.html, Cristian 2 nov). Comunidad real (Jose, 3 nov): publicaciones, comentarios,
// miembros, activos hoy y líderes de 30 días salen de la base de datos (lib/datos/comunidad). Lo de demo (lib/demo) queda
// guardado pero ya no se enseña. Sin la tarjeta «Próximo directo»: el Calendario está oculto por ahora.
async function Contenido() {
  const yo = await exigirSesion("/comunidad");
  if ((await accesoSeccion(yo, "comunidad")) === "candado") return <SoloCompleto {...CANDADOS.comunidad} />;
  const autor: Autor = { nombre: yo.nombre, iniciales: iniciales(yo.nombre), nivel: 0, color: "" };
  const [publicaciones, cabecera] = await Promise.all([leerComunidad(yo), leerCabecera()]);
  const lideres: { autor: Autor; puntos: number }[] = cabecera.lideres.map((l) => ({ autor: { nombre: l.nombre, iniciales: iniciales(l.nombre), nivel: 0, color: "" }, puntos: l.puntos }));
  return (
    <Feed
      iniciales={publicaciones}
      yo={autor}
      equipo={esEquipo(yo)}
      miembros={{ total: cabecera.miembros, activosHoy: cabecera.activosHoy }}
      caras={lideres.slice(0, 4).map((l) => l.autor)}
      lateral={
        <section className="pd-vidrio lideres-c">
          <span className="pd-etiqueta">Líderes · 30 días</span>
          {lideres.map((l, i) => (
            <div className="lider-c" key={l.autor.nombre}>
              <b className="pos">{String(i + 1).padStart(2, "0")}</b>
              <Avatar autor={l.autor} chico />
              <span className="nombre">{l.autor.nombre}</span>
              <small>+{l.puntos}</small>
            </div>
          ))}
          {!lideres.length && <p className="vacio-c">Todavía no hay puntos este mes. Completa clases y entregables para salir aquí.</p>}
        </section>
      }
    />
  );
}

export default function Comunidad() {
  return (
    <Suspense fallback={<p className="cargando">Cargando la comunidad…</p>}>
      <Contenido />
    </Suspense>
  );
}
