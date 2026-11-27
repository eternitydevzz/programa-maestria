"use client";
// «Examen del módulo» (Jose, 27 nov: «Examen al final del módulo»): el último elemento de la lista de clases, con su
// estado. Abre el examen en el popup de la marca (HacerTest). Al aprobar se recarga: el módulo siguiente se abre al momento.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/Icon";
import { HacerTest } from "@/components/tests/HacerTest";
import { Modal } from "@/components/ui/Modal";

export type ExamenInfo = { id: string; titulo: string; aprobado: boolean; mejor: string | null };

export function ExamenDelModulo({ examen }: { examen: ExamenInfo }) {
  const [abierto, setAbierto] = useState(false);
  const router = useRouter();
  const estado = examen.aprobado ? `Aprobado${examen.mejor ? ` · ${examen.mejor}` : ""}` : examen.mejor ? `Mejor nota · ${examen.mejor}` : "Sin hacer";
  return (
    <div>
      <div className="g mono">Examen</div>
      <button type="button" className={`ep examen-mod${examen.aprobado ? " hecho" : ""}`} onClick={() => setAbierto(true)}>
        <span className="n">{examen.aprobado ? <Icon nombre="check" /> : <Icon nombre="trofeo" />}</span>
        <span className="ep-t">Examen del módulo<small>{estado}</small></span>
      </button>
      {abierto && createPortal(
        <Modal abierto onCerrar={() => setAbierto(false)} etiquetadoPor="examen-modulo">
          <div className="editor-mod nivel-pop">
            <HacerTest testId={examen.id} idTitulo="examen-modulo" textoSalir="Volver a la clase"
              onSalir={() => { setAbierto(false); router.refresh(); }}
              onTerminar={(c) => { if (c.aprobado) router.refresh(); }} />
          </div>
        </Modal>, document.body)}
    </div>
  );
}
