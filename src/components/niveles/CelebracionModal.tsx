"use client";
// Pantalla de felicitación (§7.15): insignia grande con brillo, «¡Subiste de nivel!», «Descargar certificado» y el
// enlace a la colección del Perfil. Con prefers-reduced-motion no hay animación (niveles.css). Al cerrarla, no vuelve.
import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { celebracionVista } from "@/lib/acciones/niveles";
import type { ClaveNivel } from "@/lib/niveles/insignias";
import { Insignia } from "./Insignia";

export function CelebracionModal({ clave, nombre, codigo }: { clave: ClaveNivel; nombre: string; codigo: string }) {
  const [abierto, setAbierto] = useState(true);
  const cerrar = () => {
    setAbierto(false);
    void celebracionVista();
  };
  return (
    <Modal abierto={abierto} onCerrar={cerrar} etiquetadoPor="niv-cel-titulo">
      <div className="niv-cel">
        <div className="niv-cel-luz" aria-hidden="true" />
        <div className="niv-cel-insignia"><Insignia clave={clave} tam={112} /></div>
        <span className="mono">Nuevo nivel</span>
        <h2 id="niv-cel-titulo">¡Subiste de nivel! Ya eres <em>{nombre}</em></h2>
        <p>Tu certificado de {nombre} ya está listo. Descárgalo o compártelo con su enlace de verificación.</p>
        <div className="niv-cel-botones">
          <a className="btn" href={`/api/certificados/${codigo}/pdf`} onClick={() => void celebracionVista()}>Descargar certificado →</a>
          <a className="btn-sec" href="/perfil#certificados" onClick={cerrar}>Ver mis certificados</a>
        </div>
      </div>
    </Modal>
  );
}
