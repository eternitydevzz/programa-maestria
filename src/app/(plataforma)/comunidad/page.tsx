import type { Metadata } from "next";
import { ProximoMini } from "@/components/calendario/Calendario";
import { Avatar, Feed } from "@/components/comunidad/Feed";
import { LIDERES, MIEMBROS, PUBLICACIONES } from "@/lib/demo";

export const metadata: Metadata = { title: "Comunidad" };

export default function Comunidad() {
  return (
    <div className="com-grid">
      <Feed iniciales={PUBLICACIONES} />

      <aside className="com-lado">
        <section className="com-card glass">
          <div className="com-banner">
            <i>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/marca/maestria-marca.png" alt="" />
            </i>
          </div>
          <div className="com-card-txt">
            <h3>Comunidad MaestrIA</h3>
            <p>Avances, dudas y victorias de los alumnos del Sistema MaestrIA 2X. Comparte tu entregable y ayuda a otros.</p>
            <div className="com-cifras">
              <div>
                <b>{MIEMBROS.total.toLocaleString("es")}</b>
                <span>Miembros</span>
              </div>
              <div>
                <b className="verde">{MIEMBROS.enLinea}</b>
                <span>En línea</span>
              </div>
              <div>
                <b>{MIEMBROS.admins}</b>
                <span>Admins</span>
              </div>
            </div>
          </div>
        </section>

        <section className="lado-card glass">
          <span className="mono">Próximo directo</span>
          <div className="vivo-mini">
            <ProximoMini />
          </div>
        </section>

        <section className="lado-card glass">
          <span className="mono">Tabla de líderes · 30 días</span>
          {LIDERES.map((l, i) => (
            <div className="lider" key={l.autor.nombre}>
              <b className="pos">{i + 1}</b>
              <Avatar autor={l.autor} chico />
              <span className="nombre">{l.autor.nombre}</span>
              <small>+{l.puntos}</small>
            </div>
          ))}
        </section>
      </aside>
    </div>
  );
}
