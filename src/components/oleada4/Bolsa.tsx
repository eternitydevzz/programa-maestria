"use client";
// Bolsa de trabajo (mejora 10): cada oferta con sus fases y puntos. Sin postular: el formulario (mensaje + portafolio).
// Postulado: el alumno marca cada fase como hecha y el equipo la aprueba en el panel (+ sus puntos; ⭐ al terminar).
import { useActionState, useState, useTransition } from "react";
import { marcarFase, postularme } from "@/lib/acciones/oleada4";
import type { EstadoFase, Oferta } from "@/lib/datos/oleada4";

const ESTADO: Record<EstadoFase, { txt: string; cls: string }> = {
  pendiente: { txt: "Por hacer", cls: "" }, hecha: { txt: "En revisión", cls: "aviso" }, aprobada: { txt: "Aprobada", cls: "ok" }, devuelta: { txt: "Devuelta: revísala", cls: "mal" },
};

function Postular({ oferta }: { oferta: string }) {
  const [r, enviar, enviando] = useActionState(postularme, null);
  return (
    <form action={enviar} className="o4-form">
      <input type="hidden" name="oferta" value={oferta} />
      <label>Por qué quieres hacerlo<textarea name="mensaje" rows={3} required minLength={10} maxLength={2000} placeholder="Cuéntanos qué te gustaría construir y por qué tú" /></label>
      <label>Enlace a tu portafolio<input name="portafolio" type="url" required maxLength={500} placeholder="https://…" /></label>
      {r && !r.ok && <p className="login-error" role="alert">{r.error.mensaje}</p>}
      <button type="submit" className="btn" disabled={enviando}>{enviando ? "Enviando…" : "Postularme"}</button>
    </form>
  );
}

export function Bolsa({ ofertas }: { ofertas: Oferta[] }) {
  const [aviso, setAviso] = useState("");
  const [ocupado, empezar] = useTransition();
  const marcar = (post: string, fase: string) => empezar(async () => {
    const r = await marcarFase(post, fase);
    setAviso(r.ok ? "" : r.error.mensaje);
  });
  return (
    <div className="o4">
      <div className="o4-cab solido">
        <div><span className="mono">Bolsa de trabajo</span><h1>Proyectos reales para tu portafolio</h1>
          <p>Postúlate, haz cada fase y el equipo la revisa. Cada oferta suma hasta 800 puntos y, al terminarla, ganas ⭐ una estrella.</p></div>
      </div>
      {aviso && <p className="login-error" role="alert">{aviso}</p>}
      {!ofertas.length && <section className="o4-tarjeta solido"><p className="o4-vacio">Todavía no hay ofertas abiertas. Te avisaremos cuando salga la primera.</p></section>}
      {ofertas.map((o) => {
        const p = o.postulacion;
        const aprobadas = p ? o.fases.filter((f) => p.fases[f.id] === "aprobada").reduce((n, f) => n + f.puntos, 0) : 0;
        return (
          <section key={o.id} className="o4-tarjeta solido">
            <div className="o4-fila entre"><h2>{o.titulo}</h2>{p && <span className="o4-etq ok">Postulado · {aprobadas} de 800 puntos</span>}</div>
            {o.subtitulo && <p className="o4-sub">{o.subtitulo}</p>}
            {o.info && <p className="o4-texto">{o.info}</p>}
            <h3>Fases</h3>
            <ol className="o4-fases">
              {o.fases.map((f) => {
                const e: EstadoFase = p?.fases[f.id] ?? "pendiente";
                return (
                  <li key={f.id} className={e}>
                    <span><b>{f.nombre}</b><small>+{f.puntos} puntos</small></span>
                    {p ? (
                      e === "pendiente" || e === "devuelta"
                        ? <button type="button" className="o4-mini" disabled={ocupado} onClick={() => marcar(p.id, f.id)}>{e === "devuelta" ? "Devuelta: volver a marcar" : "Marcar como hecha"}</button>
                        : <span className={`o4-etq ${ESTADO[e].cls}`}>{ESTADO[e].txt}</span>
                    ) : <span />}
                  </li>
                );
              })}
            </ol>
            {!p && <Postular oferta={o.id} />}
          </section>
        );
      })}
    </div>
  );
}
