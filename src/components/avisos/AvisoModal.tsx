"use client";
// Un popup del alumno (mejora 8): directo, resumen semanal, test o «sigue por donde lo dejaste». Se marca como visto al
// enseñarse (como el de módulo nuevo): sale una sola vez aunque el alumno se vaya con el enlace.
import Link from "next/link";
import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { marcarAvisoVisto } from "@/lib/acciones/avisos";
import type { Aviso } from "@/lib/avisos/elegir";

export function AvisoModal({ aviso }: { aviso: Aviso }) {
  const [abierto, setAbierto] = useState(true);
  useEffect(() => { void marcarAvisoVisto(aviso.tipo, aviso.clave); }, [aviso.tipo, aviso.clave]);
  const cerrar = () => setAbierto(false);
  return (
    <Modal abierto={abierto} onCerrar={cerrar} etiquetadoPor="aviso-al-titulo">
      <div className="aviso-al">
        {aviso.tipo === "directo" && (
          <>
            <span className="mono">Directo</span>
            <h2 id="aviso-al-titulo">{aviso.minutos > 0 ? `Empieza en ${aviso.minutos} min` : "¡Empieza ya!"}</h2>
            <p>{aviso.titulo}</p>
            <div className="aviso-al-botones"><Link className="btn" href="/calendario" onClick={cerrar}>Unirme</Link></div>
          </>
        )}
        {aviso.tipo === "semanal" && (
          <>
            <span className="mono">Tu semana</span>
            <h2 id="aviso-al-titulo">{aviso.hechasSemana ? `Esta semana llevas ${aviso.hechasSemana} ${aviso.hechasSemana === 1 ? "clase" : "clases"}` : "Empieza la semana con fuerza"}</h2>
            <p>Para avanzar más rápido:</p>
            <ol className="aviso-al-pasos">{aviso.pasos.map((p) => <li key={p.enlace + p.texto}><Link href={p.enlace} onClick={cerrar}>{p.texto} →</Link></li>)}</ol>
          </>
        )}
        {aviso.tipo === "test" && (
          <>
            <span className="mono">Gana puntos</span>
            <h2 id="aviso-al-titulo">Tienes un test para ganar +{aviso.test.puntos} puntos</h2>
            <p>{aviso.test.titulo}</p>
            <div className="aviso-al-botones"><Link className="btn" href={aviso.test.enlace} onClick={cerrar}>Hacer el test</Link></div>
          </>
        )}
        {aviso.tipo === "sigue" && (
          <>
            <span className="mono">Sigue por donde lo dejaste</span>
            <h2 id="aviso-al-titulo">Clase {aviso.clase.num} · {aviso.clase.titulo}</h2>
            <p>{aviso.clase.modulo}</p>
            <div className="aviso-al-botones"><Link className="btn" href={aviso.clase.enlace} onClick={cerrar}>Seguir con la clase</Link></div>
          </>
        )}
        <button type="button" className="aviso-al-luego" onClick={cerrar}>Ahora no</button>
      </div>
    </Modal>
  );
}
