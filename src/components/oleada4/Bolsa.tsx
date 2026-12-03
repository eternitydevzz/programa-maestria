"use client";
// Bolsa de trabajo (mejora 10). Rebranding (Cristian, 3 dic; maqueta Frontend/maquetas/genesis-bolsa.html): portada con
// cifras, ofertas abiertas en tarjetas de ancho medio con las fases en un raíl, «Próximamente», y el historial (mis
// proyectos y los terminados de la comunidad). Postularse abre un panel lateral (antes, un formulario dentro de la página).
// Postulado: el alumno marca cada fase como hecha y el equipo la aprueba en el panel (+ sus puntos; ⭐ al terminar).
import { useActionState, useCallback, useEffect, useRef, useState, useTransition } from "react";
import { Icon } from "@/components/Icon";
import { marcarFase, postularme } from "@/lib/acciones/oleada4";
import type { EstadoFase, Oferta, Terminado } from "@/lib/datos/oleada4";

const ESTADO: Record<EstadoFase, { txt: string; cls: string }> = {
  pendiente: { txt: "Por hacer", cls: "" }, hecha: { txt: "En revisión", cls: "aviso" }, aprobada: { txt: "Aprobada", cls: "ok" }, devuelta: { txt: "Devuelta: revísala", cls: "mal" },
};
const fecha = (iso: string) => new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
const dias = (de: string, a: string) => Math.max(1, Math.round((new Date(a).getTime() - new Date(de).getTime()) / 86_400_000));
const inicial = (nombre: string) => nombre.trim().charAt(0).toUpperCase() || "·";

function Postular({ oferta, onFin }: { oferta: Oferta; onFin: () => void }) {
  const [r, enviar, enviando] = useActionState(postularme, null);
  useEffect(() => { if (r?.ok) onFin(); }, [r, onFin]);
  return (
    <form action={enviar} className="bo-form">
      <input type="hidden" name="oferta" value={oferta.id} />
      <div className="bo-resumen">
        <span><b>{oferta.fases.length} fases</b> · el equipo revisa cada una</span>
        <span><b>+{oferta.fases.reduce((n, f) => n + f.puntos, 0)} puntos</b> y ⭐ una estrella al terminar</span>
      </div>
      {oferta.info && <p className="bo-info">{oferta.info}</p>}
      <label>Por qué quieres hacerlo<textarea name="mensaje" rows={4} required minLength={10} maxLength={2000} placeholder="Cuéntanos qué te gustaría construir y por qué tú" /><small>Mínimo 10 caracteres.</small></label>
      <label>Enlace a tu portafolio<input name="portafolio" type="url" required maxLength={500} placeholder="https://…" /><small>Web, GitHub o un vídeo.</small></label>
      {r && !r.ok && <p className="login-error" role="alert">{r.error.mensaje}</p>}
      <button type="submit" className="bo-btn" disabled={enviando}>{enviando ? "Enviando…" : "Enviar mi postulación"}</button>
    </form>
  );
}

export function Bolsa({ ofertas, terminados }: { ofertas: Oferta[]; terminados: Terminado[] }) {
  const [aviso, setAviso] = useState("");
  const [ocupado, empezar] = useTransition();
  const [abierta, setAbierta] = useState<Oferta | null>(null);
  const [pestana, setPestana] = useState<"mios" | "terminados">("mios");
  const cajon = useRef<HTMLDialogElement>(null);
  const marcar = (post: string, fase: string) => empezar(async () => {
    const r = await marcarFase(post, fase);
    setAviso(r.ok ? "" : r.error.mensaje);
  });
  const abrir = (o: Oferta) => { setAbierta(o); cajon.current?.showModal(); };
  const cerrar = useCallback(() => cajon.current?.close(), []);

  const abiertas = ofertas.filter((o) => o.activa && !o.proximamente);
  const pronto = ofertas.filter((o) => o.activa && o.proximamente);
  const mios = ofertas.filter((o) => o.postulacion);
  const puntosDe = (o: Oferta) => o.fases.filter((f) => o.postulacion?.fases[f.id] === "aprobada").reduce((n, f) => n + f.puntos, 0);
  const totalDe = (o: Oferta) => o.fases.reduce((n, f) => n + f.puntos, 0);

  return (
    <div className="o4 bo">
      <section className="bo-portada">
        <div>
          <span className="mono">Bolsa de trabajo</span>
          <h1>Proyectos reales para <em>tu portafolio</em></h1>
          <p>Postúlate, haz cada fase y el equipo la revisa. Al terminar, el proyecto entra en tu portafolio y ganas ⭐ una estrella.</p>
        </div>
        <div className="bo-cifras">
          <div><b>{abiertas.length}</b><small>{abiertas.length === 1 ? "proyecto abierto" : "proyectos abiertos"} ahora</small></div>
          <div><b>800</b><small>puntos por proyecto</small></div>
          <div><b>{terminados.length}</b><small>{terminados.length === 1 ? "proyecto terminado" : "proyectos terminados"} por la comunidad</small></div>
        </div>
      </section>
      {aviso && <p className="login-error" role="alert">{aviso}</p>}

      <div className="bo-cab"><div><span className="mono">Abiertos ahora</span><h2>Elige tu próximo proyecto</h2></div><p>Cada fase la revisa el equipo.</p></div>
      {!abiertas.length && <section className="bo-vacio">Todavía no hay proyectos abiertos. Te avisaremos cuando salga el primero.</section>}
      <section className="bo-abiertos">
        {abiertas.map((o, i) => {
          const p = o.postulacion;
          const hechas = p ? o.fases.filter((f) => p.fases[f.id] === "aprobada").length : 0;
          return (
            <article key={o.id} className="bo-proy">
              <div className={`bo-tapa c${(i % 2) + 1}`}>
                <span className="bo-icono"><Icon nombre="herramienta" /></span>
                <span className="bo-chip vivo"><i />{p ? `Estás dentro · ${hechas} de ${o.fases.length} aprobadas` : "Abierto"}</span>
              </div>
              <div className="bo-cuerpo">
                <h3>{o.titulo}</h3>
                {o.subtitulo && <p className="bo-sub">{o.subtitulo}</p>}
                {p ? (
                  <ol className="bo-mis-fases">
                    {o.fases.map((f) => {
                      const e: EstadoFase = p.fases[f.id] ?? "pendiente";
                      return (
                        <li key={f.id} className={e}>
                          <span><b>{f.nombre}</b><small>+{f.puntos} puntos</small></span>
                          {e === "pendiente" || e === "devuelta"
                            ? <button type="button" className="o4-mini" disabled={ocupado} onClick={() => marcar(p.id, f.id)}>{e === "devuelta" ? "Devuelta: volver a marcar" : "Marcar como hecha"}</button>
                            : <span className={`o4-etq ${ESTADO[e].cls}`}>{ESTADO[e].txt}</span>}
                        </li>
                      );
                    })}
                  </ol>
                ) : (
                  <ol className="bo-fases" aria-label="Fases" style={{ gridTemplateColumns: `repeat(${o.fases.length}, minmax(0, 1fr))` }}>
                    {o.fases.map((f) => <li key={f.id}><span className="n">{f.orden}</span><b>{f.nombre}</b><small>+{f.puntos}</small></li>)}
                  </ol>
                )}
                <div className="bo-pie">
                  {p
                    ? <div className="bo-premio"><b>{puntosDe(o)}</b><span>de {totalDe(o)} puntos</span></div>
                    : <div className="bo-premio"><b>+{totalDe(o)}</b><span>puntos · ⭐</span></div>}
                  {!p && <button type="button" className="bo-btn" onClick={() => abrir(o)}>Ver y postularme <Icon nombre="derecha" /></button>}
                </div>
              </div>
            </article>
          );
        })}
      </section>

      {pronto.length > 0 && (
        <>
          <div className="bo-cab"><div><span className="mono">Próximamente</span><h2>Lo que viene</h2></div><p>Te avisamos en la campana cuando se abran.</p></div>
          <section className="bo-pronto">
            {pronto.map((o) => (
              <div key={o.id} className="bo-pron">
                <div className="top"><span className="ic"><Icon nombre="reloj" /></span><span className="bo-chip">Pronto</span></div>
                <h4>{o.titulo}</h4>
                {o.subtitulo && <p>{o.subtitulo}</p>}
                <small>+{totalDe(o)} puntos · {o.fases.length} fases</small>
              </div>
            ))}
          </section>
        </>
      )}

      <div className="bo-cab"><div><span className="mono">Historial</span><h2>Proyectos</h2></div>
        <div className="bo-pest" role="tablist" aria-label="Historial">
          <button type="button" role="tab" aria-selected={pestana === "mios"} onClick={() => setPestana("mios")}>Mis proyectos</button>
          <button type="button" role="tab" aria-selected={pestana === "terminados"} onClick={() => setPestana("terminados")}>Terminados</button>
        </div>
      </div>
      <section className="bo-hist" role="tabpanel">
        {pestana === "mios" ? (
          mios.length ? mios.map((o) => {
            const p = o.postulacion!;
            const hechas = o.fases.filter((f) => p.fases[f.id] === "aprobada").length;
            const fin = hechas === o.fases.length;
            return (
              <div key={o.id} className="bo-fila">
                <span className="bo-av yo">{inicial(o.titulo)}</span>
                <span><b>{o.titulo}</b><small>Te postulaste el {fecha(p.fecha)}</small><small className="movil">{hechas} de {o.fases.length} fases · {puntosDe(o)} / {totalDe(o)} pts</small></span>
                <span className="oc"><b>{hechas} de {o.fases.length} fases</b><span className="bo-barra"><i style={{ width: `${Math.round((hechas / Math.max(1, o.fases.length)) * 100)}%` }} /></span></span>
                <span className="oc"><span className="num">{puntosDe(o)}</span> <small>/ {totalDe(o)} pts</small></span>
                <span className={`bo-est ${fin ? "ok" : "curso"}`}>{fin ? "Terminado" : "En curso"}</span>
              </div>
            );
          }) : <p className="bo-nada">Todavía no te has postulado a ningún proyecto.</p>
        ) : (
          terminados.length ? terminados.map((t, i) => (
            <div key={i} className="bo-fila">
              <span className="bo-av">{inicial(t.alumno)}</span>
              <span><b>{t.oferta}</b><small>Terminado el {fecha(t.terminado)}</small><small className="movil">{t.alumno} · {dias(t.empezado, t.terminado)} días · {t.puntos} pts ⭐</small></span>
              <span className="oc"><b>{t.alumno}</b><small>Lo hizo</small></span>
              <span className="oc"><span className="num">{dias(t.empezado, t.terminado)}</span> <small>{dias(t.empezado, t.terminado) === 1 ? "día" : "días"} · {t.puntos} pts ⭐</small></span>
              <span className="bo-est ok">Terminado</span>
            </div>
          )) : <p className="bo-nada">Aún no hay proyectos terminados. El primero en acabar uno sale aquí.</p>
        )}
      </section>

      <dialog ref={cajon} className="bo-cajon" aria-labelledby="bo-cajon-t" onClick={(e) => { if (e.target === e.currentTarget) cerrar(); }}>
        <div className="bo-cajon-in">
          <button type="button" className="bo-cerrar" onClick={cerrar} aria-label="Cerrar"><span aria-hidden="true">×</span></button>
          <span className="mono">Postularme</span>
          <h3 id="bo-cajon-t">{abierta?.titulo}</h3>
          {abierta && <Postular key={abierta.id} oferta={abierta} onFin={cerrar} />}
        </div>
      </dialog>
    </div>
  );
}
