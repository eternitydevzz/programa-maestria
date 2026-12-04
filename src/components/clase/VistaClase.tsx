"use client";
// Página de clase completa (§7.5 del plan; diseño de maquetas/clase-v2.html, Cristian 2 nov): vídeo y lista del módulo
// lado a lado desde 1.100 px, el contenido en pestañas (una pestaña vacía no sale) y, en móvil, anterior y siguiente
// abajo. En móvil la clase va primero y la lista después.
import Link from "next/link";
import { useEffect, useMemo, useOptimistic, useRef, useState, useTransition, type ReactNode } from "react";
import { Icon } from "@/components/Icon";
import { Etiqueta } from "@/components/ui/Etiqueta";
import { useSubirPlan } from "@/components/planes/PopupSubirPlan";
import { guardarNota, marcarClase, marcarPaso } from "@/lib/acciones/progreso";
import { BloquePrompt, BotonCopiar, copiarTexto } from "@/components/ui/BloquePrompt";
import { ReproductorBunny } from "@/components/clase/ReproductorBunny";
import { SinVideo } from "@/components/clase/SinVideo";
import { abrirEditorEn } from "@/components/clase/eventos";
import type { Pestana as PestanaEditor } from "@/components/panel/contenido/EditorClase";
import { Pasos } from "@/components/ui/Pasos";
import { nivelesDiagrama, textoParaClaude, type ContenidoClase, type Diagrama } from "@/lib/clase/contenido";
import type { ArchivoClase, ClaseLista, ModuloTarjeta, RecursoRel, SkillClase } from "@/lib/datos/programa";

// «Sigue leyendo» abre /recursos/[slug], que llega en la Fase 6 (Biblioteca). Hasta entonces el bloque no sale,
// como cualquier bloque vacío, para no llevar a nadie a una página que no existe (Cristian, 30 oct).
const RECURSOS_LISTOS = true; // Fase 6 · A3b: /recursos/[slug] ya existe

type Props = {
  modulo: ModuloTarjeta;
  clases: ClaseLista[];
  actual: ClaseLista;
  club: boolean;
  contenido: ContenidoClase | null;
  activo: string | null;
  duracion: number | null;
  skills: SkillClase[];
  archivos: ArchivoClase[];
  relacionados: RecursoRel[];
  pasos: number[];
  nota: string;
  vistaPrevia?: boolean;   // panel: se ve igual, pero marcar, los pasos y las notas no se guardan
  entregable?: ReactNode;  // formulario del entregable (Fase 4, de servidor: llega de la página; null en el Club y el equipo)
  equipo?: boolean;        // editor y admin: todas las pestañas, aunque estén vacías, para rellenarlas (Cristian, 2 nov)
  preguntasMaestro?: string[];   // 2-3 preguntas de esta clase con respuesta guardada: abren Maestro (Cristian, 3 nov)
  examen?: ReactNode;      // «Examen del módulo» al final de la lista de clases (27 nov; ExamenDelModulo, llega de la página)
  cabecera?: ReactNode;    // ruta, título y «Te llevas» (CabeceraClase): van dentro de la tarjeta del vídeo (clase v4, 2 dic)
};

const tamano = (b: number) => (b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1).replace(".", ",")} MB`);

// Diagrama interactivo en SVG propio: clic en un recuadro → su detalle. Horizontal en escritorio, vertical en móvil.
export function DiagramaClase({ d }: { d: Diagrama }) {
  const [elegido, setElegido] = useState<string | null>(d.nodos[0]?.id ?? null);
  const filas = useMemo(() => nivelesDiagrama(d), [d]);
  const nodo = d.nodos.find((n) => n.id === elegido);
  return (
    <div className="diagrama">
      <div className="diagrama-niveles">
        {filas.map((fila, i) => (
          <div key={i} className="diagrama-nivel">
            {fila.map((id) => {
              const n = d.nodos.find((x) => x.id === id)!;
              return (
                <button key={id} type="button" className={`nodo${elegido === id ? " si" : ""}${n.tipo ? ` ${n.tipo}` : ""}`} onClick={() => setElegido(id)} aria-pressed={elegido === id}>
                  {n.titulo}
                </button>
              );
            })}
            {i < filas.length - 1 && <span className="diagrama-flecha" aria-hidden="true">→</span>}
          </div>
        ))}
      </div>
      {nodo?.detalle && <p className="diagrama-detalle"><b>{nodo.titulo}:</b> {nodo.detalle}</p>}
    </div>
  );
}

// Se guarda 800 ms después de dejar de escribir. Si sale antes (siguiente clase, atrás, cerrar la pestaña, o Next
// esconde la página al navegar), lo pendiente se guarda en ese momento: nunca se descarta.
function Notas({ claseId, inicial, vistaPrevia }: { claseId: string; inicial: string; vistaPrevia?: boolean }) {
  const [texto, setTexto] = useState(inicial);
  const [estado, setEstado] = useState<"" | "guardando" | "guardado" | "error">("");
  const espera = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendiente = useRef<string | null>(null);
  const ultimo = useRef(0); // solo el último guardado pinta el estado (si dos se cruzan)

  const guardar = async (v: string) => {
    pendiente.current = null;
    if (vistaPrevia) return;
    const n = ++ultimo.current;
    setEstado("guardando");
    const r = await guardarNota(claseId, v);
    if (n === ultimo.current) setEstado(r.ok ? "guardado" : "error");
  };
  const cambiar = (v: string) => {
    setTexto(v);
    setEstado("");
    pendiente.current = v;
    if (espera.current) clearTimeout(espera.current);
    espera.current = setTimeout(() => guardar(v), 800);
  };
  useEffect(() => {
    const alSalir = () => {
      if (espera.current) clearTimeout(espera.current);
      const v = pendiente.current;
      pendiente.current = null;
      if (v !== null && !vistaPrevia) void guardarNota(claseId, v);
    };
    addEventListener("pagehide", alSalir);
    return () => {
      removeEventListener("pagehide", alSalir);
      alSalir(); // al desmontar o al esconderse la página: se guarda lo pendiente
    };
  }, [claseId, vistaPrevia]);
  return (
    <div className="notas">
      <textarea value={texto} onChange={(e) => cambiar(e.target.value)} maxLength={20000} placeholder="Escribe aquí lo que quieras recordar de esta clase. Se guarda solo." aria-label="Mis notas" />
      <p className="guardado" role="status">{estado === "guardando" ? "Guardando…" : estado === "guardado" ? "Guardado ✓" : estado === "error" ? "No se pudo guardar. Vuelve a intentarlo." : ""}</p>
    </div>
  );
}

function Transcripcion({ texto }: { texto: string }) {
  const [busca, setBusca] = useState("");
  const partes = busca.length >= 2 ? texto.split(new RegExp(`(${busca.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi")) : [texto];
  return (
    <details className="transcripcion">
      <summary>Ver la transcripción <Icon nombre="abajo" /></summary>
      <div className="transcripcion-barra">
        <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar en la transcripción" aria-label="Buscar en la transcripción" />
        <BotonCopiar texto={texto} />
      </div>
      <p className="transcripcion-texto">{partes.map((p, i) => (i % 2 ? <mark key={i}>{p}</mark> : p))}</p>
    </details>
  );
}

// Pestañas (maquetas/clase-v2.html, Cristian 2 nov): el contenido en pestañas en vez de 10 bloques seguidos. Una
// pestaña sin nada no sale. Todas se pintan y solo se esconden: las notas y el entregable no pierden lo escrito.
type Pestana = "resumen" | "prompts" | "archivos" | "tarea" | "leer" | "transcripcion" | "notas";

export function VistaClase(p: Props) {
  const { abrir } = useSubirPlan();
  const c = p.contenido;
  const [hecha, setHecha] = useState(p.actual.hecha);
  const [hechaVista, ponerHecha] = useOptimistic(hecha);
  const [pasos, setPasos] = useState(new Set(p.pasos));
  const [, empezar] = useTransition();
  const [aviso, setAviso] = useState("");
  const [copiado, setCopiado] = useState(false);
  // La lista va abierta al lado desde 1.200 px (clase v3; a 1.024 el vídeo quedaba en 346 px); por debajo, plegada al
  // entrar. Al abrir, su scroll (solo el de la lista, sin mover la página) deja la clase actual en el centro
  const refLista = useRef<HTMLDetailsElement>(null);
  const refHoja = useRef<HTMLDialogElement>(null);
  const centrar = (raiz: HTMLElement | null) => {
    const caja = raiz?.querySelector<HTMLElement>(".grupos");
    const actual = caja?.querySelector<HTMLElement>(".ep.actual");
    if (caja && actual) caja.scrollTop += actual.getBoundingClientRect().top - caja.getBoundingClientRect().top - caja.clientHeight / 2 + actual.offsetHeight / 2;
  };
  // Clase v4: por debajo de 1.200 px la lista se abre en una hoja que sube desde abajo (maquetas/clase-v4a.html)
  const abrirHoja = () => { refHoja.current?.showModal(); centrar(refHoja.current); };
  useEffect(() => {
    const ajustar = () => { if (refLista.current && innerWidth >= 1200 && !refLista.current.open) { refLista.current.open = true; centrar(refLista.current); } };
    ajustar();
    centrar(refLista.current);
    addEventListener("resize", ajustar);
    return () => removeEventListener("resize", ajustar);
  }, []);

  const delPlan = p.clases.filter((x) => !(p.club && x.soloCompleto));
  const indice = delPlan.findIndex((x) => x.id === p.actual.id);
  const siguiente = delPlan.slice(indice + 1).find((x) => !x.candado);
  const anterior = delPlan.slice(0, Math.max(indice, 0)).reverse().find((x) => !x.candado);
  const hechas = delPlan.filter((x) => (x.id === p.actual.id ? hechaVista : x.hecha)).length;
  const pct = delPlan.length ? Math.round((hechas / delPlan.length) * 100) : 0;
  const minutos = delPlan.reduce((n, x) => n + (x.duracion ?? 0), 0);
  const grupos = [...new Set(p.clases.map((x) => x.grupo))];
  const enlace = (x: ClaseLista) => `/classroom/${p.modulo.slug}/${x.num}`;

  const e = p.equipo;   // el equipo ve también las pestañas vacías
  const pestanas = useMemo(() => [
    (e || c?.resumen || c?.checklist.length || c?.diagrama) && { id: "resumen", etq: "Resumen", n: c?.checklist.length ? `${c.checklist.length} pasos` : "" },
    (e || c?.prompts.length || p.skills.length) && { id: "prompts", etq: "Prompts", n: (c?.prompts.length ?? 0) + p.skills.length ? String((c?.prompts.length ?? 0) + p.skills.length) : "" },
    (e || p.archivos.length) && { id: "archivos", etq: "Archivos", n: p.archivos.length ? String(p.archivos.length) : "" },
    (e || p.activo || c?.tu_tarea) && { id: "tarea", etq: "Tu tarea", n: "" },
    RECURSOS_LISTOS && (e || p.relacionados.length) && { id: "leer", etq: "Sigue leyendo", n: p.relacionados.length ? String(p.relacionados.length) : "" },
    (e || c?.transcripcion) && { id: "transcripcion", etq: "Transcripción", n: "" },
    { id: "notas", etq: "Mis notas", n: "" },
  ].filter(Boolean) as { id: Pestana; etq: string; n: string }[], [e, c, p.skills.length, p.archivos.length, p.activo, p.relacionados.length]);
  // El equipo: en cada pestaña, «Editar» (o «+ Añadir» si está vacía) abre el editor justo en esa parte (Cristian, 2 nov)
  const editar = (en: PestanaEditor, estaVacia: boolean, que: string) => e ? (
    <div className={`editar-pestana${estaVacia ? " vacia" : ""}`}>
      {estaVacia && <p>Vacía: los alumnos no ven esta pestaña hasta que tenga algo.</p>}
      <button type="button" className={estaVacia ? "btn" : "btn-sec peque"} onClick={() => abrirEditorEn(en)}>{estaVacia ? `+ Añadir ${que}` : `Editar ${que}`}</button>
    </div>
  ) : null;
  const [pestana, setPestana] = useState<Pestana>(pestanas[0].id);
  const ver = (id: Pestana) => pestana !== id;   // para hidden={ver("…")}
  // «Ver mi tarea» (Mis tareas, Cristian 3 dic): con #tarea en el enlace, la clase abre en «Tu tarea» y baja hasta ella
  useEffect(() => {
    if (location.hash !== "#tarea" || !pestanas.some((t) => t.id === "tarea")) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- el #tarea del enlace solo existe en el navegador
    setPestana("tarea");
    requestAnimationFrame(() => document.getElementById("panel-tarea")?.scrollIntoView({ block: "start" }));
  }, [pestanas]);

  const alternarHecha = () =>
    empezar(async () => {
      const nuevo = !hecha;
      ponerHecha(nuevo);
      setAviso("");
      if (p.vistaPrevia) return setHecha(nuevo);
      const r = await marcarClase(p.actual.id, nuevo);
      if (r.ok) setHecha(r.datos.hecha);
      else setAviso(r.error.mensaje);
    });

  const alternarPaso = (i: number) => {
    const nuevo = new Set(pasos);
    const hecho = !nuevo.has(i);
    if (hecho) nuevo.add(i);
    else nuevo.delete(i);
    setPasos(nuevo);
    if (p.vistaPrevia) return;
    empezar(async () => {
      const r = await marcarPaso(p.actual.id, i, hecho);
      if (!r.ok) setAviso(r.error.mensaje);
    });
  };

  const copiarClaude = async () => {
    const ok = await copiarTexto(textoParaClaude({ modulo: p.modulo.titulo, clase: `Clase ${p.actual.num} · ${p.actual.titulo}`, resumen: c?.resumen ?? null, transcripcion: c?.transcripcion ?? null, checklist: c?.checklist ?? [], prompts: c?.prompts ?? [] }));
    setCopiado(ok);
    setAviso(ok ? "" : "Tu navegador no deja copiar. Selecciona el texto a mano.");
    if (ok) setTimeout(() => setCopiado(false), 2000);
  };

  const cabLista = (
    <>
        {p.modulo.portada && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.modulo.portada} alt="" width={128} height={72} />
        )}
        <span className="lista-tit">
          <b>{p.modulo.titulo}</b>
          <small>{hechas} de {delPlan.length} clases{minutos ? ` · ${minutos >= 60 ? `${Math.floor(minutos / 60)} h ${minutos % 60} min` : `${minutos} min`}` : ""}</small>
        </span>
        <span className="anillo" style={{ "--p": `${pct}%` } as React.CSSProperties} role="img" aria-label={`${pct}% del módulo`}>{pct}%</span>
    </>
  );
  const listaClases = (
      <div className="grupos">
        {grupos.map((g) => (
          <div key={g}>
            {g && <div className="g mono">{g}</div>}
            {p.clases.filter((x) => x.grupo === g).map((x) => {
              const ok = x.id === p.actual.id ? hechaVista : x.hecha;
              const contenido = (
                <>
                  <span className="n">{ok ? <Icon nombre="check" /> : x.num}</span>
                  <span className="ep-t">{x.titulo}</span>
                  {x.borrador && <Etiqueta className="borrador">Borrador</Etiqueta>}
                  {x.candado ? (
                    <span className="cand" aria-label={x.candado.motivo === "plan" ? "Incluido en el programa completo" : "Todavía cerrada"}><Icon nombre="candado" /></span>
                  ) : (
                    !!x.duracion && <small className="min">{x.duracion} min</small>
                  )}
                </>
              );
              const clase = `ep${ok ? " hecho" : ""}${x.id === p.actual.id ? " actual" : ""}${x.candado ? " bloq" : ""}`;
              if (x.candado?.motivo === "plan") return <button key={x.id} type="button" className={clase} onClick={() => abrir(`El episodio ${x.num}`)}>{contenido}</button>;
              if (x.candado) return <span key={x.id} className={clase}>{contenido}</span>;
              return <Link key={x.id} href={enlace(x)} className={clase} aria-current={x.id === p.actual.id ? "page" : undefined}>{contenido}</Link>;
            })}
          </div>
        ))}
        {p.examen}
      </div>
  );
  const lista = (
    <details className="lista glass" ref={refLista}>
      <summary>{cabLista}<span className="flecha"><Icon nombre="abajo" /></span></summary>
      {listaClases}
    </details>
  );
  const hoja = (
    <>
      <button type="button" className="ver-clases" onClick={abrirHoja}>
        <span className="anillo" style={{ "--p": `${pct}%` } as React.CSSProperties} aria-hidden="true">{pct}%</span>
        <span className="lista-tit"><b>Clase {p.actual.num} de {String(p.clases.length).padStart(2, "0")}</b><small>{p.modulo.titulo} · {hechas} hechas</small></span>
        <span className="ir">Ver las clases <Icon nombre="abajo" /></span>
      </button>
      {/* Clic fuera, en una clase o en un candado (abre el popup del plan) = se cierra */}
      <dialog className="hoja-clases" ref={refHoja} aria-label="Clases del módulo"
        onClick={(ev) => { if (ev.target === ev.currentTarget || (ev.target as Element).closest(".grupos a, .grupos button")) ev.currentTarget.close(); }}>
        <div className="hoja-cab">{cabLista}<button type="button" className="cerrar" aria-label="Cerrar" onClick={() => refHoja.current?.close()}>✕</button></div>
        {listaClases}
      </dialog>
    </>
  );

  return (
    <div className="zona">
      {/* Clase v3 (maquetas/clase-v3b.html, Jose 28 nov): vídeo y acciones en una tarjeta; la lista justo después (al
          lado desde 1.024 px, a la misma altura; debajo del vídeo en móvil); el contenido en una tarjeta con pestañas */}
      <section className="reproductor-clase glass" aria-label="Clase">
        {p.cabecera}
        {c?.bunny_video_id ? (
          <ReproductorBunny
            key={p.actual.id}
            claseId={p.actual.id}
            titulo={p.actual.titulo}
            // eslint-disable-next-line @next/next/no-img-element
            portada={p.modulo.portada ? <img src={p.modulo.portada} alt="" /> : null}
            pie={<div className="pie"><span>Clase grabada{p.duracion ? ` · ${p.duracion} min` : ""}</span><span>Cargando el vídeo…</span></div>}
          />
        ) : (
          <SinVideo
            tipo={p.actual.tipo}
            duracion={p.duracion}
            // eslint-disable-next-line @next/next/no-img-element
            portada={p.modulo.portada ? <img src={p.modulo.portada} alt="" /> : null}
          />
        )}

        {p.actual.borrador && <Etiqueta className="borrador">Borrador · solo lo ve el equipo</Etiqueta>}

        <div className="acciones">
          <button type="button" className={`btn-sec marcar${hechaVista ? " hecha" : ""}`} onClick={alternarHecha} aria-pressed={hechaVista}>
            <i aria-hidden="true">{hechaVista && <Icon nombre="check" />}</i> {hechaVista ? "Completada" : "Marcar completada"}
          </button>
          <button type="button" className="btn-sec" onClick={copiarClaude}><Icon nombre={copiado ? "check" : "copiar"} /> {copiado ? "Copiado" : "Copiar para Claude"}</button>
          {/* Anterior + Siguiente juntos a la derecha; si no caben, bajan enteros a la fila de abajo */}
          <div className="nav-clase">
            {anterior && <Link href={enlace(anterior)} className="btn-sec ant" title="Clase anterior"><Icon nombre="izquierda" /><span className="solo-lector">Anterior</span></Link>}
            {siguiente && <Link href={enlace(siguiente)} className="btn">Siguiente clase <Icon nombre="derecha" /></Link>}
          </div>
        </div>
      </section>

      {lista}
      {hoja}

      <div className="lectura">
        {aviso && <p className="login-error" role="alert">{aviso}</p>}
        {!!p.preguntasMaestro?.length && (
          <div className="preguntas-maestro glass">
            <span className="mono"><Icon nombre="maestro" /> Pregúntale a Maestro</span>
            <div>{p.preguntasMaestro.map((q) => <Link key={q} href={`/maestro?p=${encodeURIComponent(q)}`}>{q}</Link>)}</div>
          </div>
        )}

        <div className="contenido-clase glass">
        <div className="pestanas" role="tablist" aria-label="Contenido de la clase">
          {pestanas.map((t) => (
            <button key={t.id} type="button" role="tab" id={`pest-${t.id}`} aria-controls={`panel-${t.id}`} aria-selected={pestana === t.id} onClick={() => setPestana(t.id)}>
              {t.etq}{t.n && <span>{t.n}</span>}
            </button>
          ))}
        </div>

        <section className="bloque" role="tabpanel" id="panel-resumen" aria-labelledby="pest-resumen" hidden={ver("resumen")}>
          {c?.resumen && (<><span className="mono">En corto</span><p className="resumen">{c.resumen}</p></>)}
          {/* El primer recurso de «Sigue leyendo» es el de la clase (Cristian, 9 nov) */}
          {RECURSOS_LISTOS && p.relacionados[0] && <Link href={`/recursos/${p.relacionados[0].slug}`} className="btn ver-recurso">Ver recurso <Icon nombre="derecha" /></Link>}
          {!!c?.checklist.length && (<><h2>Pasos de esta clase</h2><Pasos pasos={c.checklist} hechos={pasos} onAlternar={alternarPaso} /></>)}
          {c?.diagrama && (<><h2>Cómo encaja</h2><DiagramaClase d={c.diagrama} /></>)}
          {editar("resumen", !c?.resumen && !c?.checklist.length && !c?.diagrama, "resumen")}
        </section>

        <section className="bloque" role="tabpanel" id="panel-prompts" aria-labelledby="pest-prompts" hidden={ver("prompts")}>
          {!!c?.prompts.length && (<><span className="mono">Prompts</span><h2>{c.prompts.length === 1 ? "Prompt de la clase" : "Prompts de la clase"}</h2>{c.prompts.map((pr, i) => <BloquePrompt key={i} titulo={pr.titulo} texto={pr.texto} />)}</>)}
          {!!p.skills.length && (
            <>
              <h2>Skills para Claude</h2>
              {p.skills.map((s) => (
                <BloquePrompt
                  key={s.id}
                  titulo={s.nombre}
                  acciones={
                    <>
                      {s.texto_pegar && <BotonCopiar texto={s.texto_pegar} etiqueta="Copiar texto" />}
                      {s.skill_md && (
                        <a className="btn-sec peque" download="SKILL.md" href={`data:text/markdown;charset=utf-8,${encodeURIComponent(s.skill_md)}`}>
                          <Icon nombre="descarga" /> Descargar SKILL.md
                        </a>
                      )}
                    </>
                  }
                >
                  {s.descripcion && <p className="skill-desc">{s.descripcion}</p>}
                  {s.skill_md && <p className="skill-desc">Cómo instalarla: guarda el archivo en <code>~/.claude/skills/{s.nombre.toLowerCase().replace(/[^a-z0-9]+/g, "-")}/SKILL.md</code> y abre Claude Code.</p>}
                </BloquePrompt>
              ))}
            </>
          )}
          {editar("prompts", !c?.prompts.length && !p.skills.length, "prompts")}
        </section>

        <section className="bloque" role="tabpanel" id="panel-archivos" aria-labelledby="pest-archivos" hidden={ver("archivos")}>
          <span className="mono">Archivos</span>
          {editar("archivos", !p.archivos.length, "archivos")}
          <div className="archivos">
            {p.archivos.map((a) => (
              <div key={a.id} className="archivo">
                <Icon nombre="descarga" />
                <div>{a.nombre}<br /><small>{a.tipo} · {tamano(a.tamano)}</small></div>
                <a className="btn-sec peque" href={`/api/archivos/${a.id}`}>Descargar</a>
              </div>
            ))}
          </div>
        </section>

        <section className="bloque" role="tabpanel" id="panel-tarea" aria-labelledby="pest-tarea" hidden={ver("tarea")}>
          {/* Rebranding (3 dic): pasos numerados (haz esto → lo que miramos → entrégalo) y el activo como meta arriba */}
          {editar("rubrica", !p.activo && !c?.tu_tarea, "la tarea")}
          {p.activo && (
            <div className="activo-card">
              <i><Icon nombre="estrella" /></i>
              <div><span className="mono">Activo que te llevas</span><strong>{p.activo}</strong></div>
            </div>
          )}
          <ol className="tt-pasos">
            {c?.tu_tarea && <li className="tarea"><span className="mono">Tu tarea</span><p>{c.tu_tarea}</p></li>}
            {/* Rúbrica y entregable: solo programa completo (en el Club sale «Tu tarea» sin ellos, decisión 12) */}
            {!p.club && !!c?.rubrica.length && (
              <li className="rubrica"><span className="mono">Lo que miramos al revisar</span><ul>{c.rubrica.map((r, i) => <li key={i}>{r}</li>)}</ul></li>
            )}
            {p.entregable && <li className="tt-entrega"><span className="mono">Entrégalo</span>{p.entregable}</li>}
          </ol>
        </section>

        <section className="bloque" role="tabpanel" id="panel-leer" aria-labelledby="pest-leer" hidden={ver("leer")}>
          <span className="mono">Recursos relacionados</span>
          <h2>Sigue leyendo</h2>
          {editar("relacionados", !p.relacionados.length, "recursos")}
          <div className="relacionados">
            {p.relacionados.map((r) => (
              <Link key={r.slug} href={`/recursos/${r.slug}`} className="rel glass"><span className="tipo">{r.tipo}</span><h3>{r.titulo}</h3></Link>
            ))}
          </div>
        </section>

        <section className="bloque" role="tabpanel" id="panel-transcripcion" aria-labelledby="pest-transcripcion" hidden={ver("transcripcion")}>
          <span className="mono">Transcripción</span>
          {c?.transcripcion && <Transcripcion texto={c.transcripcion} />}
          {editar("transcripcion", !c?.transcripcion, "la transcripción")}
        </section>

        <section className="bloque" role="tabpanel" id="panel-notas" aria-labelledby="pest-notas" hidden={ver("notas")}>
          <span className="mono">Mis notas</span>
          <Notas claseId={p.actual.id} inicial={p.nota} vistaPrevia={p.vistaPrevia} />
        </section>
        </div>

        {siguiente && (
          <Link href={enlace(siguiente)} className="siguiente">
            <div><span className="mono">Siguiente</span><h3>{siguiente.titulo}</h3></div>
            <b aria-hidden="true">→</b>
          </Link>
        )}
      </div>

      {/* Móvil (clase v4): anterior, completar y siguiente siempre a mano, abajo */}
      <div className="barra-movil">
        {anterior ? <Link href={enlace(anterior)} className="btn-sec ant"><Icon nombre="izquierda" /><span className="solo-lector">Anterior</span></Link> : <span />}
        <button type="button" className={`btn-sec marcar${hechaVista ? " hecha" : ""}`} onClick={alternarHecha} aria-pressed={hechaVista}>
          <i aria-hidden="true">{hechaVista && <Icon nombre="check" />}</i> {hechaVista ? "Hecha" : "Completar"}
        </button>
        {siguiente ? <Link href={enlace(siguiente)} className="btn">Siguiente <Icon nombre="derecha" /></Link> : <span />}
      </div>
    </div>
  );
}
