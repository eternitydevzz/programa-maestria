"use client";
// Popup «¡Nuevo módulo desbloqueado!» (Fase 5, 27 nov; Jose: «celebración, como la de subir de nivel»): portada, título y
// «Empezar módulo →» a su primera clase (/classroom/<slug> lleva a la primera abierta). Si se abren varios a la vez, un
// solo popup con todos. Se marca como visto al enseñarse (no al cerrarlo), como CelebracionModal: sale una sola vez
// aunque el alumno se vaya con el enlace. Con prefers-reduced-motion no hay animación (niveles.css).
import { startTransition, useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/Icon";
import { Modal } from "@/components/ui/Modal";
import { celebrarModulos } from "@/lib/acciones/modulos";
import type { ModuloNuevo } from "@/lib/modulos/celebracion";
import { alternarSilencio, estaSilenciado, prepararSonidos, sonido } from "@/lib/sonidos";

// En el navegador va en un portal al final de <body> (delante de cualquier otro popup); en el servidor, donde está
const nada = () => () => {};
const enlace = (m: ModuloNuevo) => `/classroom/${encodeURIComponent(m.slug)}`;

export function ModuloDesbloqueadoModal({ modulos }: { modulos: ModuloNuevo[] }) {
  const [abierto, setAbierto] = useState(true);
  const [mudoElegido, setMudoElegido] = useState<boolean | null>(null);
  const mudoGuardado = useSyncExternalStore(nada, estaSilenciado, () => false);
  const mudo = mudoElegido ?? mudoGuardado;
  const ids = modulos.map((m) => m.id).join(",");
  useEffect(() => {
    startTransition(async () => {
      await celebrarModulos(ids.split(","));
    });
    prepararSonidos();
    sonido.subirNivel();   // suena si el audio ya está abierto; al cargar la página, el navegador puede no dejar
  }, [ids]);
  const cerrar = () => setAbierto(false);
  const enNavegador = useSyncExternalStore(nada, () => true, () => false);
  const [uno] = modulos;
  const varios = modulos.length > 1;

  const modal = (
    <Modal abierto={abierto} onCerrar={cerrar} etiquetadoPor="mod-cel-titulo">
      <div className="niv-cel mod-cel">
        <div className="niv-cel-luz" aria-hidden="true" />
        <button type="button" className="sonido-test mod-cel-sonido" aria-pressed={mudo}
          aria-label={mudo ? "Activar sonido" : "Silenciar sonido"} title={mudo ? "Activar sonido" : "Silenciar sonido"}
          onClick={() => setMudoElegido(alternarSilencio())}>
          <Icon nombre={mudo ? "silencio" : "volumen"} />
        </button>
        {varios ? (
          <>
            <span className="mono">Nuevos módulos</span>
            <h2 id="mod-cel-titulo">¡Tienes {modulos.length} módulos nuevos!</h2>
            <ul className="mod-cel-lista">
              {modulos.map((m) => (
                <li key={m.id}>
                  <a href={enlace(m)} onClick={cerrar}>
                    {m.portada ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={m.portada} alt="" />
                    ) : (
                      <span className="mod-cel-sin-portada" aria-hidden="true" />
                    )}
                    <span>{m.titulo}</span>
                    <b>Empezar →</b>
                  </a>
                </li>
              ))}
            </ul>
          </>
        ) : (
          uno && (
            <>
              {uno.portada && (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="mod-cel-portada" src={uno.portada} alt="" />
              )}
              <span className="mono">Nuevo módulo</span>
              <h2 id="mod-cel-titulo">¡Nuevo módulo desbloqueado!</h2>
              <p className="mod-cel-nombre">{uno.titulo}</p>
              <div className="niv-cel-botones">
                <a className="btn" href={enlace(uno)} onClick={cerrar}>Empezar módulo →</a>
              </div>
            </>
          )
        )}
      </div>
    </Modal>
  );
  return enNavegador ? createPortal(modal, document.body) : modal;
}
