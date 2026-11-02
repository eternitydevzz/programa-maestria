import type { Metadata } from "next";
import { CANDADOS, SoloCompleto } from "@/components/planes/SoloCompleto";
import { accesoSeccion } from "@/lib/datos/secciones";
import { Suspense } from "react";
import { ProximoMini } from "@/components/calendario/Calendario";
import { Avatar, Feed } from "@/components/comunidad/Feed";
import { exigirSesion } from "@/lib/dal";
import { LIDERES, MIEMBROS, PUBLICACIONES, type Autor } from "@/lib/demo";

export const metadata: Metadata = { title: "Comunidad" };

// Comunidad premium (maqueta comunidad-d.html, Cristian 2 nov). Las publicaciones, los líderes y el directo siguen siendo
// los de demo (la comunidad real es una fase futura); quien escribe ya es el alumno de verdad (antes ponía «Jose»).
async function Contenido() {
  const yo = await exigirSesion("/comunidad");
  if ((await accesoSeccion(yo, "comunidad")) === "candado") return <SoloCompleto {...CANDADOS.comunidad} />;
  const iniciales = yo.nombre.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join("") || "·";
  const autor: Autor = { nombre: yo.nombre, iniciales, nivel: 0, color: "" };
  return (
    <Feed
      iniciales={PUBLICACIONES}
      yo={autor}
      miembros={MIEMBROS}
      caras={LIDERES.slice(0, 4).map((l) => l.autor)}
      lateral={
        <>
          <section className="pd-lienzo directo-c">
            <div className="pd-aurora" aria-hidden="true"><i /><i /><i /></div>
            <span className="pd-etiqueta">Próximo directo</span>
            <div className="vivo-mini"><ProximoMini /></div>
          </section>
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
