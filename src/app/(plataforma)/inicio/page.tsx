import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AnuncioActivo } from "@/components/anuncios/AnuncioActivo";
import { NuevaClase } from "@/components/inicio/NuevaClase";
import { SaludoNivel, TuNivel } from "@/components/niveles/TuNivel";
import { Icon } from "@/components/Icon";
import { CandadoPlan } from "@/components/planes/PopupSubirPlan";
import { exigirSesion } from "@/lib/dal";
import { leerInicio } from "@/lib/datos/programa";

export const metadata: Metadata = { title: "Inicio" };

// Inicio como el de la Biblioteca (§7.3, maqueta aprobada). Lo que llega en otras fases: «Tu nivel» con las
// insignias (Fase 4/8), el próximo directo (Fase 7), los anuncios (Fase 5) y el aviso «Nueva clase» (Fase 3).
async function Contenido() {
  const yo = await exigirSesion("/inicio");
  const d = await leerInicio(yo);
  const nombre = yo.nombre.split(" ")[0];
  const enlace = (c: { slug: string; num: string }) => `/classroom/${c.slug}/${c.num}`;
  return (
    <div className="inicio">
      <section className="bento" aria-label="Inicio">
        <div className="b b-hero glass">
          <div>
            <Suspense fallback={<span className="mono">Hola, {nombre}</span>}><SaludoNivel /></Suspense>
            <h1>Te damos la bienvenida a Código Maestria: aquí tienes todo lo que necesitas para <em>Vender Sistemas IA en USA</em>.</h1>
            <p>No veas 1.000 horas de vídeo: dale 1.000 horas de trabajo a la IA.</p>
          </div>
          {d.continuar ? (
            <Link className="btn" href={enlace(d.continuar)}>Continuar: {d.continuar.codigo} · Clase {d.continuar.num} <Icon nombre="derecha" /></Link>
          ) : (
            <Link className="btn" href="/classroom">Ir al Classroom <Icon nombre="derecha" /></Link>
          )}
        </div>
        {d.destacada && (
          <Link className="b b-video" href={enlace(d.destacada)}>
            <div className="portada">
              {d.destacada.portada ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={d.destacada.portada} alt="" />
              ) : (
                <div className="portada-texto">{d.destacada.modulo}</div>
              )}
              <span className="play"><Icon nombre="play" /></span>
            </div>
            <div className="txt">
              <span className="tipo">Clase destacada</span>
              <h3>{d.destacada.titulo}</h3>
              <small>{d.destacada.codigo} · {d.destacada.modulo} · Clase {d.destacada.num}</small>
            </div>
          </Link>
        )}
      </section>

      {/* Anuncio activo (Fase 5): para los dos planes; sin anuncio no pinta nada */}
      <Suspense fallback={null}>
        <AnuncioActivo />
      </Suspense>

      {/* Fase 8: tu nivel y la barra de experiencia */}
      <Suspense fallback={null}>
        <TuNivel numero="01" />
      </Suspense>

      {d.empieza.length > 0 && (
        <section className="sec">
          <div className="tit"><div><span className="mono">02 · Clases en vídeo</span><h2>Empieza por aquí</h2></div><Link className="ver" href="/classroom">Ver el Classroom →</Link></div>
          <div className="clases">
            {d.empieza.map((c) => (
              <Link key={`${c.slug}-${c.num}`} className="clase glass tarjeta" href={enlace(c)}>
                <div className="img">
                  {c.portada ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={c.portada} alt="" />
                  ) : (
                    <div className="portada-texto">{c.modulo}</div>
                  )}
                  <span className="play"><Icon nombre="play" /></span>
                  {c.hecha && <span className="tipo verde hecha">Vista</span>}
                </div>
                <div className="pie"><span className="mono">{c.codigo} · {c.num}</span><h3>{c.titulo}</h3></div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="sec">
        <div className="tit"><div><span className="mono">03 · Tu ruta</span><h2>Lo siguiente para ti</h2></div></div>
        {d.ruta.length ? (
          <div className="ruta">
            {d.ruta.map((c, i) => (
              <Link key={`${c.slug}-${c.num}`} className="paso glass tarjeta" href={enlace(c)}>
                <b>{i + 1}</b>
                <div><span className="mono">{c.codigo} · Clase {c.num}</span><h3>{c.titulo}</h3></div>
                <span className="flecha">→</span>
              </Link>
            ))}
          </div>
        ) : (
          <p className="ruta-vacia">Has terminado todo lo que tienes abierto. El próximo módulo se abre pronto.</p>
        )}
      </section>

      {d.club && (
        <section className="sec">
          <div className="tit"><div><span className="mono">03 · Esta semana</span><h2>Lo que pasa en Código Maestria</h2></div></div>
          <div className="semana">
            <CandadoPlan que="Todo esto" className="t t-oscura">
              <span className="mono">Programa completo</span>
              <h3>Lo que te falta en el programa completo →</h3>
              <p>Directos L · X · V, entregables revisados, Sistemas, Simulador de ventas y 10 usos de Maestro al día.</p>
            </CandadoPlan>
          </div>
        </section>
      )}
      {/* Aviso «Nueva clase» (C2): clases publicadas en los últimos 7 días que el alumno tiene abiertas */}
      <Suspense fallback={null}>
        <NuevaClase />
      </Suspense>
    </div>
  );
}

export default function Inicio() {
  return (
    <Suspense fallback={<p className="cargando">Cargando…</p>}>
      <Contenido />
    </Suspense>
  );
}
