import type { Metadata } from "next";
import { CANDADOS, SoloCompleto } from "@/components/planes/SoloCompleto";
import { accesoSeccion, esEquipo, leerSecciones } from "@/lib/datos/secciones";
import { accesoA } from "@/lib/secciones/secciones";
import { Suspense } from "react";
import { ProximoMini } from "@/components/calendario/Calendario";
import { Avatar, Feed } from "@/components/comunidad/Feed";
import { iniciales } from "@/lib/comunidad/comunidad";
import { leerCabecera, leerComunidad } from "@/lib/datos/comunidad";
import { exigirSesion } from "@/lib/dal";
import { urlFoto } from "@/lib/foto-perfil";
import type { Autor } from "@/lib/demo";

export const metadata: Metadata = { title: "Comunidad" };

// Comunidad premium (maqueta comunidad-d.html, Cristian 2 nov). Comunidad real (Jose, 3 nov): publicaciones, comentarios,
// miembros, activos hoy y líderes de 30 días salen de la base de datos (lib/datos/comunidad). Lo de demo (lib/demo) queda
// guardado pero ya no se enseña. «Próximo directo» y el acceso a Directos, solo si ve el Calendario; el enlace a Maestro de
// las preguntas, solo si ve Maestro (engranaje de secciones; Cristian, 3 nov).
async function Contenido() {
  const yo = await exigirSesion("/comunidad");
  if ((await accesoSeccion(yo, "comunidad")) === "candado") return <SoloCompleto {...CANDADOS.comunidad} />;
  const [publicaciones, cabecera, secciones, miFoto] = await Promise.all([leerComunidad(yo), leerCabecera(), leerSecciones(), urlFoto(yo)]);
  const autor: Autor = { nombre: yo.nombre, iniciales: iniciales(yo.nombre), nivel: 0, color: "", foto: miFoto };
  const ve = (s: "calendario" | "maestro") => accesoA(secciones[s], yo.plan, esEquipo(yo)) === "ve";
  const directos = ve("calendario");
  const lideres: { autor: Autor; puntos: number }[] = cabecera.lideres.map((l) => ({ autor: { nombre: l.nombre, iniciales: iniciales(l.nombre), nivel: 0, color: "", foto: l.foto }, puntos: l.puntos }));
  return (
    <Feed
      iniciales={publicaciones ?? []}
      fallo={publicaciones === null}
      directos={directos}
      maestro={ve("maestro")}
      yo={autor}
      equipo={esEquipo(yo)}
      miembros={{ total: cabecera.miembros, activosHoy: cabecera.activosHoy }}
      caras={lideres.slice(0, 4).map((l) => l.autor)}
      lateral={
        <>
        {directos && (
          <section className="pd-lienzo directo-c">
            <div className="pd-aurora" aria-hidden="true"><i /><i /><i /></div>
            <span className="pd-etiqueta">Próximo directo</span>
            <div className="vivo-mini"><ProximoMini /></div>
          </section>
        )}
        <section className="pd-vidrio como-c">
          <span className="pd-etiqueta">Cómo funciona</span>
          <ul>
            <li><b>Victorias y entregables</b><span>Comparte lo que vas construyendo: clientes, sistemas instalados, tareas.</span></li>
            <li><b>Preguntas</b><span>Si te atascas, pregunta. Ayudar a otro también cuenta: comentar suma puntos.</span></li>
            <li><b>Anuncios</b><span>El equipo publica aquí las novedades del programa.</span></li>
          </ul>
        </section>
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
