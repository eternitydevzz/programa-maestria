import type { Metadata } from "next";
import { CANDADOS, SoloCompleto } from "@/components/planes/SoloCompleto";
import { accesoSeccion, esEquipo } from "@/lib/datos/secciones";
import { Suspense } from "react";
import { Avatar, Feed } from "@/components/comunidad/Feed";
import { iniciales } from "@/lib/comunidad/comunidad";
import { leerComunidad } from "@/lib/datos/comunidad";
import { exigirSesion } from "@/lib/dal";
import { LIDERES, MIEMBROS, PUBLICACIONES, type Autor } from "@/lib/demo";

export const metadata: Metadata = { title: "Comunidad" };

// Comunidad premium (maqueta comunidad-d.html, Cristian 2 nov). Comunidad real (Jose, 3 nov): las publicaciones y los
// comentarios de verdad van arriba (lib/datos/comunidad); las de demo, los miembros y los líderes siguen debajo de momento.
// Sin la tarjeta «Próximo directo»: el Calendario está oculto por ahora (Jose, 3 nov).
async function Contenido() {
  const yo = await exigirSesion("/comunidad");
  if ((await accesoSeccion(yo, "comunidad")) === "candado") return <SoloCompleto {...CANDADOS.comunidad} />;
  const autor: Autor = { nombre: yo.nombre, iniciales: iniciales(yo.nombre), nivel: 0, color: "" };
  const reales = await leerComunidad(yo);
  return (
    <Feed
      iniciales={[...reales, ...PUBLICACIONES]}
      yo={autor}
      equipo={esEquipo(yo)}
      miembros={MIEMBROS}
      caras={LIDERES.slice(0, 4).map((l) => l.autor)}
      lateral={
        <>
          <section className="pd-vidrio lideres-c">
            <span className="pd-etiqueta">Líderes · 30 días</span>
            {LIDERES.map((l, i) => (
              <div className="lider-c" key={l.autor.nombre}>
                <b className="pos">{String(i + 1).padStart(2, "0")}</b>
                <Avatar autor={l.autor} chico />
                <span className="nombre">{l.autor.nombre}</span>
                <small>+{l.puntos}</small>
              </div>
            ))}
          </section>
        </>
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
