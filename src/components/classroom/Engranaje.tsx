"use client";
// Engranaje del equipo en cada tarjeta del Classroom (plan §8.4, «Controles en el sitio»; Cristian, 30 oct: solo enseña
// el desbloqueo y «Editar», que abre ese módulo en el panel). No hay maqueta de esta pieza: usa el botón redondo y el
// cristal de la marca (como «Cerrar» del popup y las tarjetas), con las variables de base.css.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { Etiqueta } from "@/components/ui/Etiqueta";
import type { Desbloqueo } from "@/lib/datos/programa";

const fecha = (f: string) => new Date(`${f}T00:00:00`).toLocaleDateString("es-ES", { day: "numeric", month: "short" });

export function Engranaje({ moduloId, titulo, d, borrador }: { moduloId: string; titulo: string; d: Desbloqueo; borrador: boolean }) {
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: MouseEvent) => caja.current && !caja.current.contains(e.target as Node) && setAbierto(false);
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(false);
    addEventListener("mousedown", fuera);
    addEventListener("keydown", tecla);
    return () => { removeEventListener("mousedown", fuera); removeEventListener("keydown", tecla); };
  }, [abierto]);

  return (
    <div className="engranaje" ref={caja}>
      <button type="button" className="engranaje-boton" aria-expanded={abierto} aria-label={`Desbloqueo de ${titulo}`} onClick={() => setAbierto((a) => !a)}>
        <Icon nombre="herramienta" />
      </button>
      {abierto && (
        <div className="engranaje-panel glass" role="dialog" aria-label={`Desbloqueo de ${titulo}`}>
          <span className="mono">Desbloqueo</span>
          {d.fecha ? (
            <p>Se abre el <b>{fecha(d.fecha)}</b> en los dos planes.</p>
          ) : (
            <p>Club: <b>semana {d.club}</b> · Completo: <b>semana {d.completo}</b></p>
          )}
          <span className="fila-botones">
            <Etiqueta className={d.oculto ? "gris" : "verde"}>{d.oculto ? "Oculto" : "Visible"}</Etiqueta>
            {borrador && <Etiqueta className="borrador">Borrador</Etiqueta>}
          </span>
          <Link className="btn-sec peque" href={`/admin/contenido?modulo=${moduloId}`}>Editar <Icon nombre="derecha" /></Link>
        </div>
      )}
    </div>
  );
}
