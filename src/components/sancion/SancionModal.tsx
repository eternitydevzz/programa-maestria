"use client";
// Popup de sanción: qué pasó, qué se quitó y las reglas nuevas. Solo «Entendido» lo marca como visto (con Esc o tocando
// fuera se cierra, pero vuelve a salir en la siguiente página).
import { useState, useTransition } from "react";
import { Modal } from "@/components/ui/Modal";
import { entenderSancion } from "@/lib/acciones/sancion";
import type { Sancion } from "@/lib/datos/sancion";

export function SancionModal({ sancion: s, nombre }: { sancion: Sancion; nombre: string }) {
  const [abierto, setAbierto] = useState(true);
  const [ocupado, empezar] = useTransition();
  const entendido = () => empezar(async () => { await entenderSancion(s.id); setAbierto(false); });
  return (
    <Modal abierto={abierto} onCerrar={() => setAbierto(false)} etiquetadoPor="sancion-titulo">
      <div className="sancion" role="alertdialog" aria-describedby="sancion-texto">
        <span className="sancion-icono" aria-hidden="true">⚠</span>
        <span className="mono">Aviso del equipo</span>
        <h2 id="sancion-titulo">{nombre ? `${nombre}, hemos` : "Hemos"} tenido que quitarte tus puntos de Carreras</h2>
        <p id="sancion-texto">Repetiste muchas partidas seguidas cambiando de nivel para no esperar, hasta aprenderte las respuestas. Así se ganaban miles de puntos en una hora, y eso no es justo para tus compañeros: las Carreras son para demostrar lo que sabes.</p>
        <div className="sancion-cifras">
          <div className="menos"><b>−{s.puntos.toLocaleString("es-ES", { useGrouping: "always" })}</b><small>puntos de Carreras quitados</small></div>
          <div><b>{s.partidas}</b><small>partidas borradas</small></div>
        </div>
        <p>Tus demás puntos (clases, módulos, tests y comunidad) no cambian. Puedes volver a jugar con las reglas nuevas:</p>
        <ul className="sancion-reglas">
          <li><b>1 carrera completada por semana</b> (se renueva el lunes).</li>
          <li>Como mucho <b>3 partidas al día</b>.</li>
          <li>Si pierdes, <b>3 minutos de espera</b> para jugar cualquier nivel.</li>
        </ul>
        <button type="button" className="btn sancion-btn" onClick={entendido} disabled={ocupado}>{ocupado ? "…" : "Entendido"}</button>
        <p className="sancion-pie">Si crees que es un error, cuéntanoslo en la Comunidad.</p>
      </div>
    </Modal>
  );
}
