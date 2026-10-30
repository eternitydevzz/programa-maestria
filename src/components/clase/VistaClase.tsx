"use client";
// Página de clase completa (§7.5 del plan, diseño de maquetas/clase.html). Cada bloque vacío no sale, ni en «Ir directo a».
// Anchos: lectura fluida (máx. 820 px); lista al lado desde 1.440 px y desplegable por debajo; índice desde 1.680 px.
// En móvil la clase va primero y la lista después.
import Link from "next/link";
import { useEffect, useMemo, useOptimistic, useRef, useState, useTransition } from "react";
import { Icon } from "@/components/Icon";
import { useSubirPlan } from "@/components/planes/PopupSubirPlan";
import { guardarNota, marcarClase, marcarPaso } from "@/lib/acciones/progreso";
import { nivelesDiagrama, partirHuecos, textoParaClaude, type ContenidoClase, type Diagrama } from "@/lib/clase/contenido";
import type { ArchivoClase, ClaseLista, ModuloTarjeta, RecursoRel, SkillClase } from "@/lib/datos/programa";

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
};

async function copiar(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    return false;
  }
}

function BotonCopiar({ texto, etiqueta = "Copiar" }: { texto: string; etiqueta?: string }) {
  const [hecho, setHecho] = useState(false);
  return (
    <button type="button" className="btn-sec peque" onClick={async () => { if (await copiar(texto)) { setHecho(true); setTimeout(() => setHecho(false), 1800); } }}>
      <Icon nombre={hecho ? "check" : "copiar"} /> {hecho ? "Copiado" : etiqueta}
    </button>
  );
}

const tamano = (b: number) => (b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1).replace(".", ",")} MB`);

// Diagrama interactivo en SVG propio: clic en un recuadro → su detalle. Horizontal en escritorio, vertical en móvil.
function DiagramaClase({ d }: { d: Diagrama }) {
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

function Notas({ claseId, inicial }: { claseId: string; inicial: string }) {
  const [texto, setTexto] = useState(inicial);
  const [estado, setEstado] = useState<"" | "guardando" | "guardado" | "error">("");
  const espera = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cambiar = (v: string) => {
    setTexto(v);
    setEstado("");
    if (espera.current) clearTimeout(espera.current);
    espera.current = setTimeout(async () => {
      setEstado("guardando");
      const r = await guardarNota(claseId, v);
      setEstado(r.ok ? "guardado" : "error");
    }, 800);
  };
  useEffect(() => () => { if (espera.current) clearTimeout(espera.current); }, []);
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

export function VistaClase(p: Props) {
  const { abrir } = useSubirPlan();
  const c = p.contenido;
  const [hecha, setHecha] = useState(p.actual.hecha);
  const [hechaVista, ponerHecha] = useOptimistic(hecha);
  const [pasos, setPasos] = useState(new Set(p.pasos));
  const [, empezar] = useTransition();
  const [aviso, setAviso] = useState("");
  const [copiado, setCopiado] = useState(false);
  // La lista va abierta al lado desde 1.440 px; por debajo, plegada al entrar
  const refLista = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const ajustar = () => { if (refLista.current && innerWidth >= 1440) refLista.current.open = true; };
    ajustar();
    addEventListener("resize", ajustar);
    return () => removeEventListener("resize", ajustar);
  }, []);

  const delPlan = p.clases.filter((x) => !(p.club && x.soloCompleto));
  const indice = delPlan.findIndex((x) => x.id === p.actual.id);
  const siguiente = delPlan.slice(indice + 1).find((x) => !x.candado);
  const hechas = delPlan.filter((x) => (x.id === p.actual.id ? hechaVista : x.hecha)).length;
  const pct = delPlan.length ? Math.round((hechas / delPlan.length) * 100) : 0;
  const grupos = [...new Set(p.clases.map((x) => x.grupo))];

  // Bloques que existen (los vacíos no salen ni en «Ir directo a»)
  const bloques = [
    c?.resumen && { id: "en-corto", etq: "En corto" },
    c?.checklist.length && { id: "checklist", etq: "Checklist" },
    c?.diagrama && { id: "diagrama", etq: "Diagrama" },
    c?.prompts.length && { id: "prompts", etq: "Prompts" },
    p.skills.length && { id: "skills", etq: "Skills" },
    p.archivos.length && { id: "archivos", etq: "Archivos" },
    (p.activo || c?.tu_tarea) && { id: "activo", etq: "Tu tarea" },
    p.relacionados.length && { id: "relacionados", etq: "Sigue leyendo" },
    c?.transcripcion && { id: "transcripcion", etq: "Transcripción" },
    { id: "notas", etq: "Mis notas" },
  ].filter(Boolean) as { id: string; etq: string }[];
  const num = (id: string) => String(bloques.findIndex((b) => b.id === id) + 1).padStart(2, "0");

  const alternarHecha = () =>
    empezar(async () => {
      const nuevo = !hecha;
      ponerHecha(nuevo);
      setAviso("");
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
    empezar(async () => {
      const r = await marcarPaso(p.actual.id, i, hecho);
      if (!r.ok) setAviso(r.error.mensaje);
    });
  };

  const copiarClaude = async () => {
    const ok = await copiar(textoParaClaude({ modulo: `${p.modulo.codigo} · ${p.modulo.titulo}`, clase: `Clase ${p.actual.num} · ${p.actual.titulo}`, resumen: c?.resumen ?? null, transcripcion: c?.transcripcion ?? null, checklist: c?.checklist ?? [], prompts: c?.prompts ?? [] }));
    setCopiado(ok);
    setAviso(ok ? "" : "Tu navegador no deja copiar. Selecciona el texto a mano.");
    if (ok) setTimeout(() => setCopiado(false), 2000);
  };

  const lista = (
    <details className="lista glass" ref={refLista}>
      <summary>
        Contenido del módulo ({delPlan.length})<span className="pctm">{hechas} de {delPlan.length} · {pct}%</span>
        <span className="flecha"><Icon nombre="abajo" /></span>
      </summary>
      <div className="grupos">
        {grupos.map((g) => (
          <div key={g}>
            <div className="g mono">{g}</div>
            {p.clases.filter((x) => x.grupo === g).map((x) => {
              const ok = x.id === p.actual.id ? hechaVista : x.hecha;
              const contenido = (
                <>
                  <span className="n">{ok ? <Icon nombre="check" /> : x.num}</span>
                  <span>{x.titulo}</span>
                  {x.candado && <span className="cand" aria-label={x.candado.motivo === "plan" ? "Incluido en el programa completo" : "Todavía cerrada"}><Icon nombre="candado" /></span>}
                </>
              );
              const clase = `ep${ok ? " hecho" : ""}${x.id === p.actual.id ? " actual" : ""}${x.candado ? " bloq" : ""}`;
              if (x.candado?.motivo === "plan") return <button key={x.id} type="button" className={clase} onClick={() => abrir(`El episodio ${x.num}`)}>{contenido}</button>;
              if (x.candado) return <span key={x.id} className={clase}>{contenido}</span>;
              return <Link key={x.id} href={`/classroom/${p.modulo.slug}/${x.num}`} className={clase} aria-current={x.id === p.actual.id ? "page" : undefined}>{contenido}</Link>;
            })}
          </div>
        ))}
      </div>
    </details>
  );

  return (
    <div className="zona">
      <nav className="indice" aria-label="Índice de la clase">
        {bloques.map((b) => <a key={b.id} href={`#${b.id}`}>{b.etq}</a>)}
      </nav>

      <div className="lectura">
        <div className="video">
          {p.modulo.portada && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.modulo.portada} alt="" />
          )}
          <span className="play"><Icon nombre={p.actual.tipo === "recurso" ? "descarga" : "play"} /></span>
          <div className="pie">
            <span>{p.actual.tipo === "recurso" ? "Recurso" : "Clase grabada"}{p.duracion ? ` · ${p.duracion} min` : ""}</span>
            <span>{c?.bunny_video_id ? "Bunny Stream" : p.actual.tipo === "recurso" ? "Archivo pendiente de subir" : "Vídeo pendiente de subir"}</span>
          </div>
        </div>

        <h1 className="clase-titulo">{p.actual.titulo}</h1>

        <div className="acciones glass">
          <button type="button" className={`btn-sec marcar${hechaVista ? " hecha" : ""}`} onClick={alternarHecha} aria-pressed={hechaVista}>
            <i aria-hidden="true">{hechaVista && <Icon nombre="check" />}</i> {hechaVista ? "Completada" : "Marcar completada"}
          </button>
          <button type="button" className="btn-sec" onClick={copiarClaude}><Icon nombre={copiado ? "check" : "copiar"} /> {copiado ? "Copiado" : "Copiar para Claude"}</button>
          <span className="sp" />
          {siguiente && <Link href={`/classroom/${p.modulo.slug}/${siguiente.num}`} className="btn">Siguiente clase <Icon nombre="derecha" /></Link>}
        </div>
        {aviso && <p className="login-error" role="alert">{aviso}</p>}

        {c?.resumen && (
          <section className="bloque glass" id="en-corto">
            <span className="mono">{num("en-corto")} · En corto</span>
            <p className="resumen">{c.resumen}</p>
            {bloques.length > 2 && (
              <div className="ir" aria-label="Ir directo a">
                {bloques.filter((b) => b.id !== "en-corto").map((b) => <a key={b.id} href={`#${b.id}`}>{b.etq}</a>)}
              </div>
            )}
          </section>
        )}

        {!!c?.checklist.length && (
          <section className="bloque glass" id="checklist">
            <span className="mono">{num("checklist")} · Checklist</span>
            <h2>Pasos de esta clase</h2>
            <ul className="pasos">
              {c.checklist.map((paso, i) => (
                <li key={i} className={pasos.has(i) ? "hecho" : undefined}>
                  <button type="button" onClick={() => alternarPaso(i)} aria-pressed={pasos.has(i)} aria-label={pasos.has(i) ? `Desmarcar: ${paso}` : `Marcar: ${paso}`}>
                    <i aria-hidden="true">{pasos.has(i) && <Icon nombre="check" />}</i>
                  </button>
                  <span>{paso}</span>
                </li>
              ))}
            </ul>
            <div className="progreso-pasos">
              <span>{pasos.size} de {c.checklist.length} hechos{pasos.size === c.checklist.length ? " · ¡Listo!" : ""}</span>
              <div className="barra"><div style={{ width: `${Math.round((pasos.size / c.checklist.length) * 100)}%` }} /></div>
            </div>
          </section>
        )}

        {c?.diagrama && (
          <section className="bloque glass" id="diagrama">
            <span className="mono">{num("diagrama")} · Diagrama</span>
            <h2>Cómo encaja</h2>
            <DiagramaClase d={c.diagrama} />
          </section>
        )}

        {!!c?.prompts.length && (
          <section className="bloque glass" id="prompts">
            <span className="mono">{num("prompts")} · Prompts</span>
            <h2>{c.prompts.length === 1 ? "Prompt de la clase" : "Prompts de la clase"}</h2>
            {c.prompts.map((pr, i) => (
              <div key={i} className="prompt-card">
                <header><b>{pr.titulo}</b><BotonCopiar texto={pr.texto} etiqueta="Copiar prompt" /></header>
                <pre>{partirHuecos(pr.texto).map((x, j) => (x.hueco ? <span key={j} className="hueco">{x.texto}</span> : x.texto))}</pre>
              </div>
            ))}
          </section>
        )}

        {!!p.skills.length && (
          <section className="bloque glass" id="skills">
            <span className="mono">{num("skills")} · Skills</span>
            <h2>Skills para Claude</h2>
            {p.skills.map((s) => (
              <div key={s.id} className="prompt-card">
                <header>
                  <b>{s.nombre}</b>
                  {s.texto_pegar && <BotonCopiar texto={s.texto_pegar} etiqueta="Copiar texto" />}
                  {s.skill_md && (
                    <a className="btn-sec peque" download="SKILL.md" href={`data:text/markdown;charset=utf-8,${encodeURIComponent(s.skill_md)}`}>
                      <Icon nombre="descarga" /> Descargar SKILL.md
                    </a>
                  )}
                </header>
                {s.descripcion && <p className="skill-desc">{s.descripcion}</p>}
                {s.skill_md && <p className="skill-desc">Cómo instalarla: guarda el archivo en <code>~/.claude/skills/{s.nombre.toLowerCase().replace(/[^a-z0-9]+/g, "-")}/SKILL.md</code> y abre Claude Code.</p>}
              </div>
            ))}
          </section>
        )}

        {!!p.archivos.length && (
          <section className="bloque glass" id="archivos">
            <span className="mono">{num("archivos")} · Archivos</span>
            <h2>Para descargar</h2>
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
        )}

        {(p.activo || c?.tu_tarea) && (
          <section className="bloque glass" id="activo">
            <span className="mono">{num("activo")} · Activo que te llevas</span>
            {p.activo && (
              <div className="activo-card">
                <i><Icon nombre="estrella" /></i>
                <div><span className="mono">Activo</span><strong>{p.activo}</strong></div>
              </div>
            )}
            {c?.tu_tarea && (
              <div className="tarea"><span className="mono">Tu tarea</span><p>{c.tu_tarea}</p></div>
            )}
            {/* Rúbrica y entregable: solo programa completo (en el Club sale «Tu tarea» sin ellos, decisión 12) */}
            {!p.club && !!c?.rubrica.length && (
              <div className="rubrica"><span className="mono">Lo que miramos al revisar</span><ul>{c.rubrica.map((r, i) => <li key={i}>{r}</li>)}</ul></div>
            )}
            {!p.club && <p className="nota-fase">El envío del entregable llega en la Fase 4.</p>}
          </section>
        )}

        {!!p.relacionados.length && (
          <section className="bloque glass" id="relacionados">
            <span className="mono">{num("relacionados")} · Recursos relacionados</span>
            <h2>Sigue leyendo</h2>
            <div className="relacionados">
              {p.relacionados.map((r) => (
                <Link key={r.slug} href={`/recursos/${r.slug}`} className="rel glass"><span className="tipo">{r.tipo}</span><h3>{r.titulo}</h3></Link>
              ))}
            </div>
          </section>
        )}

        {c?.transcripcion && (
          <section className="bloque glass" id="transcripcion">
            <span className="mono">{num("transcripcion")} · Transcripción</span>
            <Transcripcion texto={c.transcripcion} />
          </section>
        )}

        <section className="bloque glass" id="notas">
          <span className="mono">{num("notas")} · Mis notas</span>
          <Notas claseId={p.actual.id} inicial={p.nota} />
        </section>

        {siguiente && (
          <Link href={`/classroom/${p.modulo.slug}/${siguiente.num}`} className="siguiente">
            <div><span className="mono">Siguiente</span><h3>{siguiente.titulo}</h3></div>
            <b aria-hidden="true">→</b>
          </Link>
        )}
      </div>

      {lista}
    </div>
  );
}
