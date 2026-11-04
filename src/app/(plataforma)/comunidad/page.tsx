import type { Metadata } from "next";
import { CANDADOS, SoloCompleto } from "@/components/planes/SoloCompleto";
import { accesoSeccion, esEquipo, leerSecciones } from "@/lib/datos/secciones";
import { accesoA } from "@/lib/secciones/secciones";
import { Suspense } from "react";
import { ProximoMini } from "@/components/calendario/Calendario";
import { Feed } from "@/components/comunidad/Feed";
import { Lideres } from "@/components/comunidad/Lideres";
import { iniciales } from "@/lib/comunidad/comunidad";
import { clasesComunidad, leerCabecera, leerComunidad } from "@/lib/datos/comunidad";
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
  const clasesP = clasesComunidad(yo);
  const [publicaciones, cabecera, secciones, miFoto, clases] = await Promise.all([
    leerComunidad(yo, clasesP.then((c) => c.mapa)), leerCabecera(), leerSecciones(), urlFoto(yo), clasesP.catch(() => ({ mapa: {}, elegibles: [] })),
  ]);
  const autor: Autor = { nombre: yo.nombre, iniciales: iniciales(yo.nombre), nivel: 0, color: "", foto: miFoto };
  const ve = (s: "calendario" | "maestro" | "ranking") => accesoA(secciones[s], yo.plan, esEquipo(yo)) === "ve";
  // Calendario oculto desde el engranaje: sin «Próximo directo» ni acceso a Directos para nadie, tampoco el equipo
  // (que sí ve las secciones ocultas en el menú; Cristian, 4 nov)
  const directos = ve("calendario") && !secciones.calendario.oculta;
  const caras: Autor[] = cabecera.treinta.primeros.slice(0, 4).map((l) => ({ nombre: l.nombre, iniciales: iniciales(l.nombre), nivel: 0, color: "", foto: l.foto }));
  return (
    <Feed
      iniciales={publicaciones ?? []}
      fallo={publicaciones === null}
      directos={directos}
      maestro={ve("maestro")}
      yo={autor}
      clases={clases.elegibles}
      equipo={esEquipo(yo)}
      miembros={{ total: cabecera.miembros, activosHoy: cabecera.activosHoy }}
      caras={caras}
      lateral={
        <>
        {/* Líderes, lo primero del lateral (Cristian, 4 nov) */}
        <Lideres treinta={cabecera.treinta} siempre={cabecera.siempre} verRanking={ve("ranking")} />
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
