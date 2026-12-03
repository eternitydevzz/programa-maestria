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

const DIA = 86_400_000;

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
  const abiertos = d.mapa.filter((m) => m.abierto).length;
  const n = d.mapa.length;
  const pos = (i: number) => (n > 1 ? (i / (n - 1)) * 100 : 0);   // % de cada módulo en el raíl
  const ultimoAbierto = d.mapa.reduce((u, m, i) => (m.abierto ? i : u), -1);
  const enCurso = d.mapa.findIndex((m) => m.enCurso);
  const idxProximo = proximo ? d.mapa.indexOf(proximo) : -1;
  const meta = d.mapa[n - 1];
  const prox3 = d.mapa.filter((m) => !m.abierto && m.abre).slice(0, 3);
  const fecha = (iso: string, mes: "short" | "long" = "short") => new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: mes }).replace(".", "");
  const enDias = (iso: string) => { const x = Math.max(0, Math.round((Date.parse(iso) - Date.parse(d.hoy)) / DIA)); return x === 0 ? "hoy" : x === 1 ? "mañana" : `en ${x} días`; };

  // Inicio (rebranding, 3 dic; maqueta genesis-inicio-v2.html): la estructura de antes (misión, clase destacada, nivel,
  // directo, ranking y ruta) con el aire de Genesis; la constelación pasa a «Tu camino hasta la certificación».
  return (
    <div className="ig">
      <section className="ig-portada ig-entra">
        <div>
          <Suspense fallback={<span className="ig-etq">Hola, {nombre}</span>}><span className="ig-etq"><SaludoNivel /></span></Suspense>
          <h1>{d.vistas ? <>Sigue construyendo tu <em>negocio con IA</em></> : <>Hoy empiezas a <em>vender sistemas IA</em></>}</h1>
          <span className="ig-mision-etq">Tu misión de hoy</span>
          <nav className="ig-mision" aria-label="Tu misión de hoy">
            {d.continuar ? (
              <Link className="ahora" href={enlace(d.continuar)}><span className="n">01</span><b>Ver {d.continuar.modulo} · Clase {d.continuar.num} · {d.continuar.titulo}</b><small>{rk.reglas.clase ? `+${rk.reglas.clase} pts` : "Ahora"}</small></Link>
            ) : (
              <Link className="ahora" href="/classroom"><span className="n">01</span><b>Repasar el Classroom: ya lo has visto todo</b><small>Classroom</small></Link>
            )}
            {test ? (
              <SubirNivel nivel={nivel} formas={formas} className="ig-mision-boton"><span className="n">02</span><b>Aprobar el {test.titulo.replace(/^Test\b/, "test")}</b><small>+{test.puntos} pts</small></SubirNivel>
            ) : ve("ranking") && (
              <Link href="/ranking"><span className="n">02</span><b>Mirar cómo vas en el ranking</b><small>Ranking</small></Link>
            )}
            {ve("comunidad") && <Link href="/comunidad"><span className="n">03</span><b>Contar en la Comunidad qué estás construyendo</b><small>{rk.reglas.comentario ? `+${rk.reglas.comentario} pts` : "Comunidad"}</small></Link>}
          </nav>
          <div className="ig-botones">
            <Link className="ig-boton-luz" href={d.continuar ? enlace(d.continuar) : "/classroom"}>{d.continuar ? "Continuar la clase" : "Ir al Classroom"} <Icon nombre="derecha" /></Link>
            <Link className="ig-boton-fino" href="/classroom">Ver el Classroom</Link>
          </div>
        </div>
        {cine && (
          <div className="ig-cine">
            <Link className="ig-pantalla" href={enlace(cine)} aria-label={`Ver la clase: ${cine.titulo}`}>
              {cine.portada ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={cine.portada} alt="" />
              ) : (
                <span className="portada-texto">{cine.modulo}</span>
              )}
              <span className="play"><Icon nombre="play" /></span>
            </Link>
            <div className="datos"><small>{d.destacada ? "Clase destacada" : "Te toca"} · {cine.modulo} · clase {cine.num}</small><h2>{cine.titulo}</h2></div>
          </div>
        )}
      </section>

      <Suspense fallback={null}>
        <AnuncioActivo />
      </Suspense>

      <section className="ig-trio">
        {nivel && (
          <div className="ig-nivel ig-caja">
            <div className="ig-anillo" style={{ "--p": progresoNivel(nivel) } as CSSProperties}>
              <Insignia clave={nivel.clave} tam={84} titulo={`Nivel ${nivel.nombre}`} />
            </div>
            <div>
              <span className="ig-etq">Tu nivel · {nivel.nombre}</span>
              <div className="ig-pts">{nivel.puntos}{nivel.siguientePuntos && <small> / {nivel.siguientePuntos} pts</small>}</div>
              <p>{nivel.siguiente ? `${nivel.faltan} puntos para ${nivel.siguiente}.` : "Has llegado al nivel máximo."}</p>
              <SubirNivel nivel={nivel} formas={formas} className="ig-boton-peq"><Icon nombre="trofeo" /> Subir de nivel</SubirNivel>
            </div>
          </div>
        )}
        {d.club ? (
          <CandadoPlan que="Los directos" className="ig-caja ig-directo">
            <span className="ig-etq">Programa completo</span>
            <h3>Directos, entregables revisados y Sistemas</h3>
            <p>Lunes, miércoles y viernes en vivo con el equipo, Simulador de ventas y 10 usos de Maestro al día.</p>
          </CandadoPlan>
        ) : ve("calendario") && (
          <ProximoDirecto directo={directo} className="ig-caja ig-directo" />
        )}
        {ve("ranking") && <Link className="ig-caja ig-rk" href="/ranking">
          <span className="ig-etq">Ranking · 30 días</span>
          {puesto ? <><span className="grande">{puesto}.º</span><p>{puesto === 1 ? "Vas primero. Que no te alcancen." : "Cada clase te acerca a los primeros."}</p></>
            : <><span className="grande">—</span><p>Aún no tienes puntos este mes. Completa una clase y entra en la tabla.</p></>}
          <span className="ig-ver">Ver el ranking →</span>
        </Link>}
      </section>

      {ruta.length > 0 ? (
        <>
          <div className="ig-cab"><div><span className="ig-etq">Tu ruta</span><h2>Lo siguiente en {ruta[0].modulo}</h2></div><Link className="ig-ver" href="/classroom">Ver el Classroom →</Link></div>
          <section className="ig-ruta">
            {ruta.map((c, i) => (
              <Link key={c.id} className={`ig-caja ig-paso${i === 0 ? " ya" : ""}`} href={enlace(c)}>
                <span className="c">{c.num}</span><small>{i === 0 ? "Ahora" : `Clase ${c.num}`}</small><b>{c.titulo}</b>
              </Link>
            ))}
          </section>
        </>
      ) : (
        <p className="ig-vacio">Has terminado todo lo que tienes abierto. El próximo módulo se abre pronto.</p>
      )}

      {n > 0 && (
        <>
          <div className="ig-cab"><div><span className="ig-etq">Tu programa</span><h2>Tu camino hasta la certificación</h2></div><Link className="ig-ver" href="/classroom">Ver los {n} módulos →</Link></div>
          <section className="ig-caja ig-prog">
            <div className="ig-pr-izq">
              <div className="ig-pr-cifras"><b>{abiertos}</b><span>de {n} módulos abiertos{prox3.length ? " · cada semana se abre uno" : ""}</span></div>
              <div className="ig-rail" style={{ "--a": ultimoAbierto < 0 ? 0 : pos(ultimoAbierto) / 100 } as CSSProperties}
                role="img" aria-label={`${abiertos} de ${n} módulos abiertos${proximo?.abre ? `; el siguiente se abre el ${fecha(proximo.abre, "long")}` : ""}`}>
                <span className="pista" /><span className="lleno" />
                {d.mapa.map((m, i) => (
                  <i key={m.codigo} style={{ left: `${pos(i)}%` }} className={i === n - 1 ? "meta" : m.abierto ? "ab" : i === idxProximo ? "sig" : undefined} title={`${m.codigo} · ${m.titulo}`} />
                ))}
                {enCurso >= 0 && <span className="pin aqui" style={{ left: `${pos(enCurso)}%` }}>↓ Estás en {d.mapa[enCurso].codigo}</span>}
                {proximo?.abre && <span className="pin sig" style={{ left: `${pos(idxProximo)}%` }}>{proximo.codigo} · {fecha(proximo.abre)}</span>}
                {meta && meta.abre && !meta.abierto && <span className="pin fin">Certificación · {fecha(meta.abre)}</span>}
              </div>
              <div className="ig-pr-ley"><span><i />Abierto</span><span><i className="n" />Por llegar</span>{n - abiertos > 0 && <span>{n - abiertos} por llegar</span>}</div>
            </div>
            {prox3.length > 0 && (
              <div className="ig-pr-der"><h3>Se abren pronto</h3>
                <ul>
                  {prox3.map((m, i) => (
                    <li key={m.codigo} className={i === 0 ? "prox" : undefined}>
                      <span className="dia"><b>{new Date(m.abre!).getDate()}</b><small>{new Date(m.abre!).toLocaleDateString("es-ES", { month: "short" }).replace(".", "").toUpperCase()}</small></span>
                      <span><strong>{m.titulo}</strong><em>{m.codigo}{i === 0 ? ` · ${enDias(m.abre!)}` : ""}</em></span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </>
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
