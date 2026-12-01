"use client";
// Popup de solicitudes (mejora 7, 1 dic; Frontend/maquetas/popup-solicitudes-b.html): una solicitud cada vez («1 de 3»).
// «Aceptar» pide el plan (sin él no se acepta, D3) y la fecha de fin como el panel; «Rechazar» abre el motivo opcional.
// Usa las mismas acciones que Panel → Solicitudes. Al decidir pasa a la siguiente; «Más tarde» lo cierra hasta la
// siguiente sesión del navegador (Q3). Va en un portal al final de <body>, como los demás popups.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore, useTransition } from "react";
import { createPortal } from "react-dom";
import { Modal } from "@/components/ui/Modal";
import { aprobarSolicitudes, rechazarSolicitud } from "@/lib/acciones/panel";
import { CLAVE_MAS_TARDE, formAceptar, haceHoras } from "@/lib/avisos/solicitudes";

export type SolicitudPopup = { id: string; nombre: string; email: string; whatsapp: string | null; creado_en: string; email_verificado_en: string | null };

const nada = () => () => {};
const aplazado = () => sessionStorage.getItem(CLAVE_MAS_TARDE) === "1";
const iniciales = (n: string) => n.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");

export function AvisosAdminModal({ solicitudes }: { solicitudes: SolicitudPopup[] }) {
  const enNavegador = useSyncExternalStore(nada, () => true, () => false);
  const yaAplazado = useSyncExternalStore(nada, aplazado, () => true);
  const [abierto, setAbierto] = useState(true);
  if (!enNavegador || yaAplazado || !abierto) return null;
  return createPortal(<PopupSolicitudes solicitudes={solicitudes} onCerrar={() => setAbierto(false)} />, document.body);
}

export function PopupSolicitudes({ solicitudes: deEntrada, onCerrar }: { solicitudes: SolicitudPopup[]; onCerrar: () => void }) {
  // La lista se congela al abrir: cada Aceptar o Rechazar vuelve a pintar el layout con una pendiente menos (1 dic: sin
  // esto, tras rechazar la 1 de 2 el popup se cerraba en vez de pasar a la 2)
  const [solicitudes] = useState(deEntrada);
  const [i, setI] = useState(0);
  const [rechazando, setRechazando] = useState(false);
  const [plan, setPlan] = useState("");
  const [hasta, setHasta] = useState("");
  const [motivo, setMotivo] = useState("");
  const [aviso, setAviso] = useState("");
  const [ocupado, empezar] = useTransition();
  const router = useRouter();
  const s = solicitudes[i];
  const total = solicitudes.length;
  if (!s) return null;

  const masTarde = () => { sessionStorage.setItem(CLAVE_MAS_TARDE, "1"); onCerrar(); };
  const siguiente = () => {
    setRechazando(false); setPlan(""); setHasta(""); setMotivo(""); setAviso("");
    if (i + 1 < total) setI(i + 1);
    else { onCerrar(); router.refresh(); }
  };
  const aceptar = () => {
    const f = formAceptar(s.id, plan, hasta);
    if (!f) return setAviso("Elige el plan para aceptar.");
    empezar(async () => {
      const r = await aprobarSolicitudes(null, f);
      if (!r.ok) return setAviso(r.error.mensaje);
      if (r.datos.aprobadas !== 1) return setAviso(r.datos.errores.join(" ") || "Esta solicitud ya no está pendiente.");
      siguiente();
    });
  };
  const rechazar = () => empezar(async () => {
    const r = await rechazarSolicitud(s.id, motivo);
    if (!r.ok) return setAviso(r.error.mensaje);
    siguiente();
  });

  return (
    <Modal abierto onCerrar={masTarde} etiquetadoPor="ps-nombre">
      <div className={`ps-caja${rechazando ? " ps-rechazando" : ""}`}>
        <div className="ps-cab"><small>Solicitud {i + 1} de {total}</small></div>
        <div className="ps-barra" aria-hidden="true"><i style={{ width: `${((i + 1) / total) * 100}%` }} /></div>
        <div className="ps-persona">
          <span className="ps-av" aria-hidden="true">{iniciales(s.nombre)}</span>
          <h2 id="ps-nombre">{s.nombre}</h2>
          <p>{s.email}</p>
          <p>{s.whatsapp ? `WhatsApp ${s.whatsapp}` : "Sin WhatsApp"}</p>
          <div className="ps-chips">
            <span className={s.email_verificado_en ? undefined : "ps-gris"}>{s.email_verificado_en ? "Email verificado" : "Email sin verificar"}</span>
            <span className="ps-gris" suppressHydrationWarning>{haceHoras(s.creado_en)}</span>
          </div>
        </div>
        {rechazando ? (
          <textarea className="ps-motivo" rows={3} maxLength={300} aria-label="Motivo del rechazo (opcional)" placeholder="Motivo (opcional, le llega por email)" value={motivo} onChange={(e) => setMotivo(e.target.value)} />
        ) : (
          <div className="ps-aprobar">
            <label>Plan
              <select value={plan} onChange={(e) => setPlan(e.target.value)} required>
                <option value="" disabled>Elige el plan</option>
                <option value="membresia">Club Código Maestria</option>
                <option value="completo">Programa completo</option>
              </select>
            </label>
            <label><span>Fecha de fin <small>(vacío = Club mientras pague; completo, 6 meses)</small></span>
              <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} />
            </label>
          </div>
        )}
        <p className="login-error" role="alert" aria-live="polite">{aviso}</p>
        <div className="ps-botones">
          <button type="button" className="ps-btn-rojo" disabled={ocupado} onClick={() => { setRechazando(!rechazando); setAviso(""); }}>{rechazando ? "Volver" : "Rechazar"}</button>
          {rechazando
            ? <button type="button" className="ps-btn ps-btn-peligro" disabled={ocupado} onClick={rechazar}>{ocupado ? "Rechazando…" : "Rechazar solicitud"}</button>
            : <button type="button" className="ps-btn" disabled={ocupado || !plan} onClick={aceptar}>{ocupado ? "Aceptando…" : "Aceptar y enviar el acceso"}</button>}
        </div>
        <div className="ps-pie">
          <Link href="/admin/solicitudes" onClick={masTarde}>Ver todas en el panel</Link>
          <button type="button" onClick={masTarde}>Más tarde</button>
        </div>
      </div>
    </Modal>
  );
}
