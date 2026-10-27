"use client";
// Vista de una clase: reproductor, acciones, activo, entregable y lista de clases del módulo.
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Icon } from "@/components/Icon";
import { alternarCompletada, porcentaje, useCompletadas } from "@/components/Progreso";
import { clasesDe, type Clase, type Modulo } from "@/lib/tipos";

// Convierte un enlace de YouTube o Vimeo en su versión para incrustar
function urlEmbebida(url: string): string | null {
  const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]{11})/);
  if (yt) return `https://www.youtube.com/embed/${yt[1]}`;
  const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}`;
  return null;
}

function Reproductor({ clase, portada }: { clase: Clase; portada: string }) {
  const embed = clase.video ? urlEmbebida(clase.video) : null;
  if (embed) {
    return (
      <div className="reproductor">
        <iframe src={embed} title={clase.titulo} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen />
      </div>
    );
  }
  return (
    <div className="reproductor">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={portada} alt="" />
      <span className="play">
        <Icon nombre={clase.tipo === "recurso" ? "descarga" : "play"} />
      </span>
      <div className="aviso">
        <span className="mono">{clase.tipo === "recurso" ? "Recurso descargable" : "Clase grabada"}</span>
        <span>{clase.tipo === "recurso" ? "Archivo pendiente de subir" : "Vídeo pendiente de subir"}</span>
      </div>
    </div>
  );
}

function Entregable({ id }: { id: string }) {
  const [enviado, setEnviado] = useState(false);
  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setEnviado(true);
  };
  if (enviado) {
    return (
      <div className="enviado">
        <Icon nombre="check" /> Entregable enviado. El equipo lo revisa y te deja feedback aquí mismo.
      </div>
    );
  }
  return (
    <form className="entregable" onSubmit={enviar}>
      <label htmlFor={`entregable-${id}`}>Tu entregable</label>
      <textarea id={`entregable-${id}`} required placeholder="Pegá un link, un texto o describí lo que hiciste" />
      <div className="entregable-pie">
        <span>El equipo lo revisa y te deja feedback aquí mismo.</span>
        <button type="submit" className="btn">
          <Icon nombre="enviar" /> Enviar entregable
        </button>
      </div>
    </form>
  );
}

export function Leccion({ modulo, indice }: { modulo: Modulo; indice: number }) {
  const completadas = useCompletadas();
  const clases = clasesDe(modulo);
  const clase = clases[indice];
  const siguiente = clases[indice + 1];
  const id = `${modulo.slug}/${clase.num}`;
  const hecha = completadas.includes(id);
  const pct = porcentaje(completadas, modulo.slug, clases.length);

  return (
    <div className="clase-grid">
      <div>
        <Reproductor key={id} clase={clase} portada={modulo.portada} />

        <section className="clase-info glass">
          <div className="clase-info-cab">
            <div>
              <span className="tipo">
                Clase {indice + 1} de {clases.length} · {clase.tipo === "recurso" ? "Recurso" : "Grabada"}
              </span>
              <h3>{clase.titulo}</h3>
            </div>
            <div className="clase-botones">
              <button type="button" className={`btn-sec${hecha ? " hecha" : ""}`} onClick={() => alternarCompletada(id)}>
                <Icon nombre="check" /> {hecha ? "Completada" : "Marcar como completada"}
              </button>
              {siguiente && (
                <Link href={`/classroom/${modulo.slug}/${siguiente.num}`} className="btn">
                  Siguiente clase <Icon nombre="derecha" />
                </Link>
              )}
            </div>
          </div>

          {clase.activo && (
            <>
              <div className="activo">
                <i>
                  <Icon nombre="estrella" />
                </i>
                <div>
                  <span className="mono">Activo que te llevas</span>
                  <strong>{clase.activo}</strong>
                </div>
              </div>
              <Entregable key={id} id={id} />
            </>
          )}
        </section>
      </div>

      <aside className="lista-clases glass" aria-label="Clases del módulo">
        <div className="lista-cab">
          <strong>Contenido del módulo</strong>
          <span>{pct}% completo</span>
        </div>
        <div className="barra">
          <div style={{ width: `${pct}%` }} />
        </div>
        {modulo.grupos.map((g) => (
          <div key={g.nombre}>
            <div className="lista-grupo">{g.nombre}</div>
            {g.clases.map((c) => {
              const ok = completadas.includes(`${modulo.slug}/${c.num}`);
              const actual = c.num === clase.num;
              return (
                <Link
                  key={c.num}
                  href={`/classroom/${modulo.slug}/${c.num}`}
                  className={`lista-item${actual ? " actual" : ""}`}
                  aria-current={actual ? "page" : undefined}
                >
                  <i className={`circulo${ok ? " ok" : ""}`}>{ok ? <Icon nombre="check" /> : c.num}</i>
                  <span>
                    {c.titulo}
                    <small>{c.tipo === "recurso" ? "Recurso" : "Grabada"}</small>
                  </span>
                </Link>
              );
            })}
          </div>
        ))}
      </aside>
    </div>
  );
}
