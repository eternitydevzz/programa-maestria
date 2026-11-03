"use client";
// Pantalla de felicitación (§7.15): insignia grande con brillo, «¡Subiste de nivel!», «Descargar certificado» y el
// enlace a la colección del Perfil. Con prefers-reduced-motion no hay animación (niveles.css). Se marca como vista al
// enseñarse (no al cerrarla): así sale una sola vez aunque el alumno se vaya con el enlace de descarga o cambie de página.
import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Modal } from "@/components/ui/Modal";
import { prepararSonidos, sonido } from "@/lib/sonidos";
import { celebracionVista } from "@/lib/acciones/niveles";
import type { ClaveNivel } from "@/lib/niveles/insignias";
import { Insignia } from "./Insignia";

// En el navegador va en un portal al final de <body>: así sale delante del popup del test que acaba de subir de nivel
// (antes quedaba detrás y parecía que no pasaba nada; Cristian, 2 y 3 nov). En el servidor se pinta donde está.
const nada = () => () => {};
export function CelebracionModal({ clave, nombre, codigo }: { clave: ClaveNivel; nombre: string; codigo: string }) {
  const [abierto, setAbierto] = useState(true);
  useEffect(() => {
    void celebracionVista();
    prepararSonidos();
    sonido.subirNivel();   // suena si el audio ya está abierto (tras el test, sí; al cargar la página, el navegador no deja)
  }, []);
  const cerrar = () => setAbierto(false);
  const enNavegador = useSyncExternalStore(nada, () => true, () => false);
  const modal = (
    <Modal abierto={abierto} onCerrar={cerrar} etiquetadoPor="niv-cel-titulo">
      <div className="niv-cel">
        <div className="niv-cel-luz" aria-hidden="true" />
        <div className="niv-cel-insignia"><Insignia clave={clave} tam={112} /></div>
        <span className="mono">Nuevo nivel</span>
        <h2 id="niv-cel-titulo">¡Subiste de nivel! Ya eres <em>{nombre}</em></h2>
        <p>Tu certificado de {nombre} ya está listo. Descárgalo o compártelo con su enlace de verificación.</p>
        <div className="niv-cel-botones">
          <a className="btn" href={`/api/certificados/${codigo}/pdf`}>Descargar certificado →</a>
          <a className="btn-sec" href="/perfil#certificados" onClick={cerrar}>Ver mis certificados</a>
        </div>
      </div>
    </Modal>
  );
  return enNavegador ? createPortal(modal, document.body) : modal;
}
