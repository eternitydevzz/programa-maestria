import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type CSSProperties } from "react";
import { AnuncioActivo } from "@/components/anuncios/AnuncioActivo";
import { SubirNivel, type FormasDeGanar } from "@/components/classroom/SubirNivel";
import { NuevaClase } from "@/components/inicio/NuevaClase";
import { ProximoDirecto } from "@/components/inicio/ProximoDirecto";
import { SaludoNivel } from "@/components/niveles/TuNivel";
import { Icon } from "@/components/Icon";
import { Insignia } from "@/components/niveles/Insignia";
import { CandadoPlan } from "@/components/planes/PopupSubirPlan";
import type { TestLista } from "@/lib/acciones/tests";
import { exigirSesion } from "@/lib/dal";
import { leerProximoDirecto } from "@/lib/datos/directos";
import { leerInicio } from "@/lib/datos/programa";
import { leerRanking } from "@/lib/datos/ranking";
import { esEquipo, leerSecciones } from "@/lib/datos/secciones";
import { accesoA, type Seccion } from "@/lib/secciones/secciones";
import { progresoNivel, resumenNivel } from "@/lib/niveles/resumen";
import { debeProvocarError } from "@/lib/probar-error";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Inicio" };

// Preguntas de ejemplo para la barra de Maestro: abren /maestro con la pregunta escrita (sin enviarla)
const SUGERENCIAS = ["¿Qué tengo que hacer esta semana?", "¿Cómo consigo mi primer cliente en USA?"];
const DIA = 86_400_000;

// Inicio premium (maqueta inicio-d.html, elegida por Cristian el 2 nov): portada azul noche con la misión de hoy y la
// clase destacada en una pantalla de cine; barra de Maestro; tu nivel, el próximo directo y tu puesto; tu ruta y el
// programa como una constelación. Solo con datos que ya existen (sin «objetivo de la semana»; Cristian, 2 nov).
async function Contenido({ searchParams }: { searchParams: Promise<{ "probar-error"?: string }> }) {
  const yo = await exigirSesion("/inicio");
  // Provocar la página de error en academy (solo cuentas de prueba; Cristian, 1 nov)
  if (debeProvocarError(yo, (await searchParams)["probar-error"])) throw new Error("Error de prueba provocado con ?probar-error=1");
  const supabase = await clienteServidor();
  const [d, rk, { data: tests }, secciones] = await Promise.all([leerInicio(yo), leerRanking("30d"), supabase.rpc("mis_tests"), leerSecciones()]);
  // Sin enlaces a secciones ocultas desde el engranaje del menú: llevarían a «no existe» (Cristian, 3 nov)
  const ve = (s: Seccion) => accesoA(secciones[s], yo.plan, esEquipo(yo)) === "ve";
  const directo = d.club ? null : await leerProximoDirecto();
  const nombre = yo.nombre.split(" ")[0];
  const enlace = (c: { slug: string; num: string }) => `/classroom/${c.slug}/${c.num}`;
  const nivel = resumenNivel(rk.yo, yo.tratamiento === "femenino");
  const formas: FormasDeGanar = { reglas: rk.reglas, continuar: d.continuar ? enlace(d.continuar) : null, club: d.club };
  const puesto = rk.filas.find((f) => f.soy_yo)?.puesto ?? null;
  // El test que toca: el primero de módulo sin aprobar (mejor el del módulo que está viendo)
  const deModulo = ((tests ?? []) as TestLista[]).filter((t) => t.tipo === "modulo" && !t.aprobado);
  const test = deModulo.find((t) => t.modulo === d.continuar?.codigo) ?? deModulo[0] ?? null;
  const cine = d.destacada ?? d.continuar;
  const ruta = [d.continuar, ...d.ruta].filter((c): c is NonNullable<typeof c> => !!c);
  const proximo = d.mapa.find((m) => !m.abierto && m.abre);
  const dias = proximo?.abre ? Math.max(0, Math.round((Date.parse(proximo.abre) - Date.parse(d.hoy)) / DIA)) : null;
  const abiertos = d.mapa.filter((m) => m.abierto).length;
  const xy = (i: number) => ({ x: ((i + 0.5) / d.mapa.length) * 100, y: i % 2 ? 30 : 70 });   // en %; la misma cuenta para estrellas y línea
  const encendidas = d.mapa.findIndex((m) => !m.abierto);

  return (
    <div className="inicio inicio-d">
      <section className="pd-lienzo heroe pd-entra">
        <div className="pd-aurora" aria-hidden="true"><i /><i /><i /></div><div className="pd-rejilla" aria-hidden="true" />
        <div>
          <Suspense fallback={<span className="pd-etiqueta">Hola, {nombre}</span>}><span className="pd-etiqueta"><SaludoNivel /></span></Suspense>
          <h1 className="pd-titular">{d.vistas ? <>Sigue construyendo tu <em>negocio con IA</em></> : <>Hoy empiezas a <em>vender sistemas IA</em></>}</h1>
          <p className="pd-sub">No veas 1.000 horas de vídeo: dale 1.000 horas de trabajo a la IA. Tu misión de hoy:</p>
          <nav className="mision" aria-label="Tu misión de hoy">
            {d.continuar ? (
              <Link className="ahora" href={enlace(d.continuar)}><span className="n">01</span>Ver {d.continuar.modulo} · Clase {d.continuar.num} · {d.continuar.titulo}<small>{rk.reglas.clase ? `+${rk.reglas.clase} pts` : "Ahora"}</small></Link>
            ) : (
              <Link className="ahora" href="/classroom"><span className="n">01</span>Repasar el Classroom: ya lo has visto todo<small>Classroom</small></Link>
            )}
            {test ? (
              <SubirNivel nivel={nivel} formas={formas} className="paso-mision"><span className="n">02</span>Aprobar el {test.titulo.replace(/^Test\b/, "test")}<small>+{test.puntos} pts</small></SubirNivel>
            ) : ve("ranking") && (
              <Link href="/ranking"><span className="n">02</span>Mirar cómo vas en el ranking<small>Ranking</small></Link>
            )}
            {ve("comunidad") && <Link href="/comunidad"><span className="n">03</span>Contar en la Comunidad qué estás construyendo<small>{rk.reglas.comentario ? `+${rk.reglas.comentario} pts` : "Comunidad"}</small></Link>}
          </nav>
          <div className="pd-botones">
            <Link className="pd-boton-luz" href={d.continuar ? enlace(d.continuar) : "/classroom"}>{d.continuar ? "Continuar la clase" : "Ir al Classroom"} <Icon nombre="derecha" /></Link>
            <Link className="pd-boton-fino" href="/classroom">Ver el Classroom</Link>
          </div>
        </div>
        {cine && (
          <div className="cine">
            <Link className="pantalla-cine" href={enlace(cine)}>
              {cine.portada ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={cine.portada} alt="" />
              ) : (
                <div className="portada-texto">{cine.modulo}</div>
              )}
              <span className="play"><Icon nombre="play" /></span>
            </Link>
            <div className="datos"><h2>{cine.titulo}</h2><small>{d.destacada ? "Clase destacada" : "Te toca"} · {cine.modulo} · Clase {cine.num}</small></div>
          </div>
        )}
      </section>

      {/* Maestro como barra de mando: escribe y abre /maestro con la pregunta (no la envía: enviar gasta un uso) */}
      {ve("maestro") && <form className="mando pd-vidrio pd-entra d1" action="/maestro" method="get" role="search">
        <span className="chispa" aria-hidden="true"><Icon nombre="maestro" /></span>
        <input name="p" maxLength={500} placeholder="Pregúntale a Maestro lo que sea sobre tu negocio…" aria-label="Pregunta para Maestro" />
        <span className="sug">{SUGERENCIAS.map((s) => <Link key={s} href={`/maestro?p=${encodeURIComponent(s)}`}>{s}</Link>)}</span>
        <button type="submit" className="ir" aria-label="Preguntar a Maestro"><Icon nombre="derecha" /></button>
      </form>}

      <Suspense fallback={null}>
        <AnuncioActivo />
      </Suspense>

      <section className="trio">
        {nivel && (
          <div className="pd-lienzo nivel-d pd-entra d2">
            <div className="pd-aurora" aria-hidden="true"><i /><i /><i /></div>
            <div className="pd-anillo" style={{ "--p": progresoNivel(nivel) } as CSSProperties}>
              <span className="pista" /><span className="lleno" /><span className="orbita" />
              <Insignia clave={nivel.clave} tam={92} titulo={`Nivel ${nivel.nombre}`} />
            </div>
            <div>
              <span className="pd-etiqueta">Tu nivel · {nivel.nombre}</span>
              <div className="pts">{nivel.puntos}{nivel.siguientePuntos && <small> / {nivel.siguientePuntos} pts</small>}</div>
              <p>{nivel.siguiente ? `${nivel.faltan} puntos para ${nivel.siguiente}.` : "Has llegado al nivel máximo."}</p>
              <SubirNivel nivel={nivel} formas={formas} className="pd-boton-luz"><Icon nombre="trofeo" /> Subir de nivel</SubirNivel>
            </div>
          </div>
        )}
        {d.club ? (
          <CandadoPlan que="Los directos" className="pd-vidrio directo-d tarjeta">
            <span className="pd-etiqueta">Programa completo</span>
            <h3>Directos, entregables revisados y Sistemas</h3>
            <p>Lunes, miércoles y viernes en vivo con el equipo, Simulador de ventas y 10 usos de Maestro al día.</p>
          </CandadoPlan>
        ) : ve("calendario") && (
          <ProximoDirecto directo={directo} className="pd-vidrio directo-d tarjeta" />
        )}
        {ve("ranking") && <Link className="pd-vidrio rk-d tarjeta" href="/ranking">
          <span className="pd-etiqueta">Ranking · 30 días</span>
          {puesto ? <><span className="grande">{puesto}.º</span><p>{puesto === 1 ? "Vas primero. Que no te alcancen." : "Cada clase te acerca a los primeros."}</p></>
            : <><span className="grande">—</span><p>Aún no tienes puntos este mes. Completa una clase y entra en la tabla.</p></>}
          <span className="ver">Ver el ranking →</span>
        </Link>}
      </section>

      {ruta.length > 0 ? (
        <>
          <div className="pd-seccion"><div><span className="pd-etiqueta">Tu ruta</span><h2>Lo siguiente en {ruta[0].modulo}</h2></div><Link className="ver" href="/classroom">Ver el Classroom →</Link></div>
          <section className="ruta-d">
            {ruta.map((c, i) => (
              <Link key={c.id} className={`pd-vidrio paso-d tarjeta${i === 0 ? " ahora" : ""}`} href={enlace(c)}>
                <span className="n">{c.num}</span><small>{i === 0 ? "Ahora" : `Clase ${c.num}`}</small><b>{c.titulo}</b>
              </Link>
            ))}
          </section>
        </>
      ) : (
        <p className="ruta-vacia">Has terminado todo lo que tienes abierto. El próximo módulo se abre pronto.</p>
      )}

      {d.mapa.length > 0 && (
        <section className="pd-lienzo cielo">
          <div className="pd-aurora" aria-hidden="true"><i /><i /><i /></div>
          <div className="cab-c">
            <div><span className="pd-etiqueta">Tu programa</span><h2>{d.mapa.length} módulos, un cielo que se enciende</h2></div>
            <div className="leyenda">
              <span><i />Abiertos · {abiertos}</span>
              {proximo && <span><i className="p" />{proximo.titulo} · {dias === 0 ? "hoy" : dias === 1 ? "mañana" : `en ${dias} días`}</span>}
              <span><i className="c" />Por llegar · {d.mapa.length - abiertos}</span>
            </div>
          </div>
          <div className="estrellas" role="list">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <polyline points={d.mapa.map((_, i) => `${xy(i).x},${xy(i).y}`).join(" ")} className="toda" />
              <polyline points={d.mapa.slice(0, encendidas < 0 ? d.mapa.length : encendidas + 1).map((_, i) => `${xy(i).x},${xy(i).y}`).join(" ")} className="hecha" />
            </svg>
            {d.mapa.map((m, i) => (
              <span key={m.codigo} role="listitem" className={`estrella${m.abierto ? " on" : ""}${m.enCurso ? " curso" : ""}${m === proximo ? " prox" : ""}`}
                style={{ left: `${xy(i).x}%`, top: `${xy(i).y}%` }} title={`${m.titulo}${m.abierto ? "" : m.abre ? ` · abre el ${new Date(m.abre).toLocaleDateString("es-ES", { day: "numeric", month: "long" })}` : ""}`}>
                <b /><span className={i % 2 ? "arriba" : undefined}>{i + 1}</span>
              </span>
            ))}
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

export default function Inicio({ searchParams }: { searchParams: Promise<{ "probar-error"?: string }> }) {
  return (
    <Suspense fallback={<p className="cargando">Cargando…</p>}>
      <Contenido searchParams={searchParams} />
    </Suspense>
  );
}
