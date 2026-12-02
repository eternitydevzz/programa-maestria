"use client";
// Chat con el mentor (mejora 14), tipo buzón: sin tiempo real (se ve al entrar o recargar). Lo usan el alumno (/mentor)
// y el mentor (/admin/mentor). Al abrirse marca como leído lo recibido.
import { useActionState, useEffect, useRef } from "react";
import { enviarMensaje, marcarChatLeido } from "@/lib/acciones/oleada4";
import type { Mensaje } from "@/lib/datos/oleada4";

export function Chat({ mensajes, mentorId, alumnoId, soyAlumno, nombreOtro }: { mensajes: Mensaje[]; mentorId: string; alumnoId: string; soyAlumno: boolean; nombreOtro: string }) {
  const [r, enviar, enviando] = useActionState(enviarMensaje, null);
  const caja = useRef<HTMLDivElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const sinLeer = mensajes.some((m) => !m.leido && m.de_alumno !== soyAlumno);
  useEffect(() => { if (sinLeer) void marcarChatLeido(alumnoId, mentorId); }, [sinLeer, alumnoId, mentorId]);
  useEffect(() => { caja.current?.scrollTo({ top: caja.current.scrollHeight }); }, [mensajes.length]);
  return (
    <section className="o4-tarjeta solido">
      <h2>{nombreOtro}</h2>
      <div className="o4-chat" ref={caja} aria-live="polite">
        {!mensajes.length && <p className="o4-vacio">{soyAlumno ? `Escribe tu primera pregunta a ${nombreOtro}. Te responderá aquí y te avisaremos en la campana.` : "Sin mensajes."}</p>}
        {mensajes.map((m) => (
          <div key={m.id} className={`o4-msg${m.de_alumno === soyAlumno ? " mio" : ""}`}>
            {m.texto}<small>{new Date(m.fecha).toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</small>
          </div>
        ))}
      </div>
      <form action={enviar} ref={form} className="o4-form">
        <input type="hidden" name="mentor" value={mentorId} />
        <input type="hidden" name="alumno" value={soyAlumno ? "" : alumnoId} />
        <label>Tu mensaje<textarea name="texto" rows={3} required maxLength={4000} placeholder="Escribe aquí" /></label>
        {r && !r.ok && <p className="login-error" role="alert">{r.error.mensaje}</p>}
        <button type="submit" className="btn" disabled={enviando}>{enviando ? "Enviando…" : "Enviar"}</button>
      </form>
    </section>
  );
}
