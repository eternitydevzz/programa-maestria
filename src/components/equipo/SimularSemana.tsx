"use client";
// «Ver como alumno» del equipo (Fase 3 · entrega 4, plan §8.4): «Simular semana» (plan y semana N, sin tocar datos) y
// «Ver borradores». Lo coloca el director junto al avatar (contrato 3) y le pasa la simulación actual:
//   <SimularSemana actual={(await vistaDe(yo)).sim} />   (solo si yo.rol es editor o admin)
// Sin maqueta propia: es el popup de la marca (Modal de ui/, .pop-texto y .pop-botones de popup.css) con el selector
// .seg de los planes; los estilos que faltan están en src/styles/equipo.css (todo dentro de .ver-como).
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/Icon";
import { Modal } from "@/components/ui/Modal";
import { simularSemana } from "@/lib/acciones/simular";
import type { Simulacion } from "@/lib/contenido/simular";

const PLAN = { membresia: "Club", completo: "Completo" } as const;

export function SimularSemana({ actual }: { actual: Simulacion | null }) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [plan, setPlan] = useState<Simulacion["plan"]>(actual?.plan ?? "membresia");
  const [semana, setSemana] = useState(actual?.semana ?? 1);
  const [borradores, setBorradores] = useState(actual?.borradores ?? false);
  const [error, setError] = useState("");
  const [guardando, empezar] = useTransition();

  const aplicar = (s: Simulacion | null) => empezar(async () => {
    setError("");
    const r = await simularSemana(s).catch(() => null);
    if (!r?.ok) return setError(r?.error.mensaje ?? "Sin conexión. Prueba de nuevo.");
    setAbierto(false);
    router.refresh();
  });
  const texto = actual ? `Viendo: ${PLAN[actual.plan]} · semana ${actual.semana}${actual.borradores ? " · borradores" : ""}` : "Ver como alumno";
  const poner = (n: number) => setSemana(Math.min(60, Math.max(1, Number.isFinite(n) ? Math.round(n) : 1)));

  return (
    <div className="ver-como">
      <button type="button" className={actual ? "btn peque" : "btn-sec peque"} aria-label={texto} onClick={() => setAbierto(true)}>
        {/* En móvil, solo el icono: el texto empujaba «Cerrar sesión» fuera y montaba el tema sobre el título (medido a 390 px) */}
        <span className="vc-largo" aria-hidden="true">{texto}</span>
        <span className="vc-corto" aria-hidden="true"><Icon nombre="usuario" /></span>
      </button>
      {/* Al body: la cabecera tiene backdrop-filter y encerraba el popup (position: fixed) en su caja */}
      {abierto && createPortal(<div className="ver-como">
      <Modal abierto={abierto} onCerrar={() => setAbierto(false)} etiquetadoPor="ver-como-titulo">
        <div className="ver-como-pop">
          <div className="pop-texto">
            <h3 id="ver-como-titulo">Ver como <b>alumno</b></h3>
            <p>El Classroom, la clase e Inicio como los ve un alumno de ese plan en esa semana. No cambia ningún dato.</p>
          </div>
          <div className="ver-como-campos">
            <div className="seg" role="group" aria-label="Plan">
              {(Object.keys(PLAN) as Simulacion["plan"][]).map((p) => (
                <button key={p} type="button" aria-pressed={plan === p} onClick={() => setPlan(p)}>{PLAN[p]}</button>
              ))}
            </div>
            <div className="ver-como-semana" role="group" aria-label="Semana">
              <button type="button" className="btn-sec peque" aria-label="Una semana menos" disabled={semana <= 1} onClick={() => poner(semana - 1)}>−</button>
              <label>Semana
                <input type="number" inputMode="numeric" min={1} max={60} value={semana} onChange={(e) => poner(Number(e.target.value))} />
              </label>
              <button type="button" className="btn-sec peque" aria-label="Una semana más" disabled={semana >= 60} onClick={() => poner(semana + 1)}>+</button>
            </div>
            <label className="ver-como-casilla">
              <input type="checkbox" checked={borradores} onChange={(e) => setBorradores(e.target.checked)} />
              <span><b>Ver borradores</b> · también lo que aún no está publicado, marcado «Borrador»</span>
            </label>
            {error && <p className="ver-como-error" role="alert">{error}</p>}
          </div>
          <div className="pop-botones">
            <button type="button" className="btn" disabled={guardando} onClick={() => aplicar({ plan, semana, borradores })}>
              {guardando ? "Aplicando…" : "Ver así →"}
            </button>
            <button type="button" className="btn-sec" disabled={guardando || !actual} onClick={() => aplicar(null)}>Dejar de simular</button>
          </div>
        </div>
      </Modal>
      </div>, document.body)}
    </div>
  );
}
