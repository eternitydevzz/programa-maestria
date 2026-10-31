import type { Metadata } from "next";
import { Suspense } from "react";
import { ProximoMini } from "@/components/calendario/Calendario";
import { Icon } from "@/components/Icon";
import { CandadoPlan } from "@/components/planes/PopupSubirPlan";
import { esClub, exigirSesion } from "@/lib/dal";
import { leerEnlaceComunidad } from "@/lib/datos/comunidad";
import { leerProximoDirecto } from "@/lib/datos/directos";

export const metadata: Metadata = { title: "Comunidad" };

// Comunidad (cierre del alumno, 31 oct): sin datos de ejemplo. Una tarjeta para entrar a la comunidad de verdad
// (ajustes.comunidad_enlace; sin enlace, «Muy pronto») y el próximo directo real (en el Club, el candado).
async function Contenido() {
  const yo = await exigirSesion("/comunidad");
  const club = esClub(yo);
  const [enlace, directo] = await Promise.all([leerEnlaceComunidad(), club ? null : leerProximoDirecto()]);
  return (
    <div className="com-grid">
      <section className="com-card glass">
        <div className="com-banner">
          <i>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/marca/maestria-marca.png" alt="" />
          </i>
        </div>
        <div className="com-card-txt">
          <h3>Comunidad Código Maestria</h3>
          <p>Avances, dudas y victorias de los alumnos. Comparte tu entregable, pregunta lo que te atasque y ayuda a otros.</p>
          <div className="com-entrar">
            {enlace ? (
              <a className="btn" href={enlace} target="_blank" rel="noopener noreferrer">
                Entrar a la comunidad <Icon nombre="externo" />
              </a>
            ) : (
              <button type="button" className="btn" disabled>
                Muy pronto
              </button>
            )}
          </div>
        </div>
      </section>

      <aside className="com-lado">
        <section className="lado-card glass">
          <span className="mono">Próximo directo</span>
          {club ? (
            <CandadoPlan que="Directos" className="vivo-mini candado-mini">
              <strong>Los directos están en el programa completo</strong>
              <small>Tres directos a la semana con el equipo y todas las grabaciones →</small>
            </CandadoPlan>
          ) : (
            <div className="vivo-mini">
              <ProximoMini directo={directo} />
            </div>
          )}
        </section>
      </aside>
    </div>
  );
}

export default function Comunidad() {
  return (
    <>
      <div className="titulo-sec primero">
        <div>
          <span className="mono">Comunidad</span>
          <h2>Aprende con los demás alumnos</h2>
        </div>
      </div>
      <Suspense fallback={<p className="cargando">Cargando…</p>}>
        <Contenido />
      </Suspense>
    </>
  );
}
