"use client";
// Popup de subir de plan (§7.17), a partir de la maqueta beta aprobada: pieza 1280×720 arriba y 2 botones.
// En móvil, hoja desde abajo (componente Modal: ✕, tocar fuera, Esc y el fondo quieto en el iPhone).
// Lo abre cualquier candado de plan del Club. Textos y agenda en ajustes.popup_subir_plan (Panel → Ajustes): el layout
// los lee en el servidor y los pasa con <FijarPopupSubirPlan>; hasta entonces salen los de siempre.
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { Icon, type NombreIcono } from "@/components/Icon";
import { Modal } from "@/components/ui/Modal";
import { POPUP_POR_DEFECTO, type PopupSubirPlan } from "@/lib/panel/ajustes-panel";

// ⚠️ El formulario previo y el webhook de la Biblioteca (web/programa.js) se copian al conectar las cuentas; de momento
// «Agendar llamada» abre el calendario. Iconos de los 4 extras, por orden.
const ICONOS: NombreIcono[] = ["candado", "terminal", "video", "check"];

// Los textos que manda el servidor (mismo patrón que FijarPlan en Shell.tsx)
let textosActuales: PopupSubirPlan = POPUP_POR_DEFECTO;
const avisos = new Set<() => void>();
const suscribir = (a: () => void) => {
  avisos.add(a);
  return () => avisos.delete(a);
};
export function FijarPopupSubirPlan({ textos }: { textos: PopupSubirPlan }) {
  useEffect(() => {
    textosActuales = textos;
    avisos.forEach((a) => a());
  }, [textos]);
  return null;
}

type Contexto = { abrir: (que?: string) => void };
const Ctx = createContext<Contexto>({ abrir: () => {} });
export const useSubirPlan = () => useContext(Ctx);

export function ProveedorSubirPlan({ children }: { children: ReactNode }) {
  const [que, setQue] = useState<string | null>(null);
  const [agenda, setAgenda] = useState(false);
  const t = useSyncExternalStore(suscribir, () => textosActuales, () => POPUP_POR_DEFECTO);
  const abrir = useCallback((q?: string) => setQue(q ?? "Esto"), []);
  const cerrar = useCallback(() => {
    setQue(null);
    setAgenda(false);
  }, []);

  return (
    <Ctx.Provider value={{ abrir }}>
      {children}
      <Modal abierto={que !== null} onCerrar={cerrar} etiquetadoPor="pop-titulo">
        {agenda ? (
          // El aviso queda debajo del calendario y se ve hasta que GHL lo dibuja encima (como en la Biblioteca)
          <div className="pop-agenda">
            <p className="pop-agenda-cargando">Cargando el calendario…</p>
            <iframe src={t.agenda} title="Agendar llamada" />
          </div>
        ) : (
          <>
            <div className="pieza">
              <div>
                <div className="mono">{t.etiqueta}</div>
                <h2>{t.titulo} {t.titulo_negrita && <b>{t.titulo_negrita}</b>}</h2>
                <p>{t.texto}</p>
              </div>
              <div className="extras">
                {t.extras.map((e, i) => (
                  <div key={i} className="extra"><Icon nombre={ICONOS[i] ?? "check"} /><span>{e.titulo}<small>{e.detalle}</small></span></div>
                ))}
              </div>
              <div className="firma">
                <span className="placa">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/marca/logo.png" alt="" />
                </span>
                Código Maestria
              </div>
            </div>
            <div className="pop-texto">
              <h3 id="pop-titulo"><b>{que}</b> {t.titulo_candado}</h3>
              <p>{t.texto_candado}</p>
            </div>
            <div className="pop-botones">
              <Link href="/planes#pagar" className="btn" onClick={cerrar}>Pasar al programa completo <Icon nombre="derecha" /></Link>
              <button type="button" className="btn-sec" onClick={() => setAgenda(true)}><Icon nombre="calendario" /> Agendar llamada</button>
            </div>
            {t.nota && <p className="pop-nota">{t.nota}</p>}
          </>
        )}
      </Modal>
    </Ctx.Provider>
  );
}

// Botón o enlace con candado de plan: abre el popup en lugar de navegar
export function CandadoPlan({ que, className, children }: { que: string; className?: string; children: ReactNode }) {
  const { abrir } = useSubirPlan();
  return (
    <button type="button" className={className} onClick={() => abrir(que)}>
      {children}
    </button>
  );
}
