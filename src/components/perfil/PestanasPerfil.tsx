"use client";
// Pestañas del Perfil D (boceto perfil-d.html, elegido por Cristian el 2 nov): Mis datos, Plan y pago, Avisos, GitHub y
// Privacidad. Los paneles son las tarjetas de siempre (llegan del servidor); aquí solo se elige cuál se ve.
import { useEffect, useState, type ReactNode } from "react";

// /perfil#plan, #email, #certificados o #contrato (emails 4, 5, 17, 22 y 25): abre la pestaña que tiene ese id dentro
// y baja hasta él (27 nov: antes siempre se abría «Mis datos»)
function pestanaDelAncla(): string | null {
  const id = decodeURIComponent(window.location.hash.slice(1));
  if (!id) return null;
  const panel = document.getElementById(id)?.closest<HTMLElement>("[role=tabpanel]");
  return panel?.id.replace(/^panel-/, "") ?? null;
}

export function PestanasPerfil({ paneles }: { paneles: { id: string; titulo: string; panel: ReactNode }[] }) {
  const [activa, setActiva] = useState(paneles[0]?.id ?? "");
  useEffect(() => {
    const abrir = () => {
      const p = pestanaDelAncla();
      if (!p) return;
      setActiva(p);
      requestAnimationFrame(() => document.getElementById(decodeURIComponent(window.location.hash.slice(1)))?.scrollIntoView({ block: "start" }));
    };
    abrir();
    window.addEventListener("hashchange", abrir);
    return () => window.removeEventListener("hashchange", abrir);
  }, []);
  return (
    <>
      <nav className="pestanas-p pd-vidrio" role="tablist" aria-label="Tu perfil">
        {paneles.map((p) => (
          <button key={p.id} type="button" role="tab" id={`tab-${p.id}`} aria-selected={activa === p.id} aria-controls={`panel-${p.id}`} onClick={() => setActiva(p.id)}>{p.titulo}</button>
        ))}
      </nav>
      {paneles.map((p) => (
        <div key={p.id} role="tabpanel" id={`panel-${p.id}`} aria-labelledby={`tab-${p.id}`} hidden={activa !== p.id}>{p.panel}</div>
      ))}
    </>
  );
}
