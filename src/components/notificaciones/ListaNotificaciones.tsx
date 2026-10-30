"use client";
// Lista de avisos (página /notificaciones y desplegable de la campanita): sin leer resaltados y «Marcar todas como leídas».
import Link from "next/link";
import { useState, useTransition } from "react";
import { marcarNotificaciones } from "@/lib/acciones/notificaciones";
import type { Notificacion } from "@/lib/datos/notificaciones";

export const cuando = (iso: string, ahora = Date.now()): string => {
  const min = Math.round((ahora - new Date(iso).getTime()) / 60_000);
  if (min < 1) return "ahora";
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.round(h / 24);
  return d === 1 ? "ayer" : d < 7 ? `hace ${d} días` : new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
};

type Props = { lista: Notificacion[]; alAbrir?: () => void; alMarcar?: () => void };

export function ListaNotificaciones({ lista, alAbrir, alMarcar }: Props) {
  const [leidas, setLeidas] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [marcando, empezar] = useTransition();
  const sinLeer = lista.filter((n) => !n.leida && !leidas.includes(n.id));

  const marcar = (ids: string[]) =>
    empezar(async () => {
      const r = await marcarNotificaciones(ids);
      if (!r.ok) return setError(r.error.mensaje);
      setLeidas((l) => [...l, ...(ids.length ? ids : lista.map((n) => n.id))]);
      alMarcar?.();
    });

  if (!lista.length) return <p className="notif-vacio">No tienes avisos todavía. Aquí verás tus entregables revisados y los módulos nuevos.</p>;

  return (
    <div className="notif-lista">
      {sinLeer.length > 0 && (
        <button type="button" className="btn-sec peque notif-todas" onClick={() => marcar([])} disabled={marcando}>
          Marcar todas como leídas
        </button>
      )}
      <ul>
        {lista.map((n) => {
          const nueva = !n.leida && !leidas.includes(n.id);
          const contenido = (
            <>
              <span className="notif-texto">{n.texto}</span>
              <small suppressHydrationWarning>{cuando(n.fecha)}</small>
            </>
          );
          return (
            <li key={n.id} className={nueva ? "nueva" : undefined}>
              {n.enlace ? (
                <Link href={n.enlace} onClick={() => { if (nueva) marcar([n.id]); alAbrir?.(); }}>{contenido}</Link>
              ) : (
                <div>{contenido}</div>
              )}
            </li>
          );
        })}
      </ul>
      {error && <p className="notif-error" role="alert">{error}</p>}
    </div>
  );
}
