"use client";
// Popup de subir de plan (§7.17), a partir de la maqueta beta aprobada: pieza 1280×720 arriba y 2 botones.
// En móvil, hoja desde abajo. Se cierra con ✕, tocando fuera o con Esc. Lo abre cualquier candado de plan del Club.
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { Icon } from "@/components/Icon";

// Agenda de la Biblioteca (mismo calendario de GHL); Programa usa su propio utm_source para entrar en la rama
// BIBLIOTECA del workflow y distinguirse (decisión 33). ⚠️ El formulario previo y el webhook de la Biblioteca
// (web/programa.js) se copian al conectar las cuentas; de momento abre el calendario.
const AGENDA = "https://api.leadconnectorhq.com/widget/booking/X7qpsbS2ChORZkwO4O3f?utm_source=agenda-biblioteca-programa";

type Contexto = { abrir: (que?: string) => void };
const Ctx = createContext<Contexto>({ abrir: () => {} });
export const useSubirPlan = () => useContext(Ctx);

export function ProveedorSubirPlan({ children }: { children: ReactNode }) {
  const [que, setQue] = useState<string | null>(null);
  const [agenda, setAgenda] = useState(false);
  const abrir = useCallback((q?: string) => setQue(q ?? "Esto"), []);
  const cerrar = useCallback(() => {
    setQue(null);
    setAgenda(false);
  }, []);

  useEffect(() => {
    if (!que) return;
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && cerrar();
    addEventListener("keydown", tecla);
    document.body.classList.add("con-popup");
    return () => {
      removeEventListener("keydown", tecla);
      document.body.classList.remove("con-popup");
    };
  }, [que, cerrar]);

  return (
    <Ctx.Provider value={{ abrir }}>
      {children}
      {que && (
        <div className="velo-pop" onClick={(e) => e.target === e.currentTarget && cerrar()}>
          <div className="pop" role="dialog" aria-modal="true" aria-labelledby="pop-titulo">
            <button type="button" className="pop-cerrar" aria-label="Cerrar" onClick={cerrar}>✕</button>
            {agenda ? (
              <iframe className="pop-agenda" src={AGENDA} title="Agendar llamada" />
            ) : (
              <>
                <div className="pieza">
                  <div>
                    <div className="mono">Programa completo</div>
                    <h2>No veas 1.000 horas: <b>dale 1.000 horas a la IA</b></h2>
                    <p>Todo lo que necesitas para vender Sistemas IA en USA, con directos, revisión y los 9 Sistemas.</p>
                  </div>
                  <div className="extras">
                    <div className="extra"><Icon nombre="candado" /><span>Todos los episodios<small>Sin candados en ningún módulo</small></span></div>
                    <div className="extra"><Icon nombre="terminal" /><span>Los 9 Sistemas<small>Repos privados de GitHub con su guía</small></span></div>
                    <div className="extra"><Icon nombre="video" /><span>Directos L · X · V<small>7 PM, hora de Nueva York</small></span></div>
                    <div className="extra"><Icon nombre="check" /><span>Entregables revisados<small>Feedback del equipo</small></span></div>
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
                  <h3 id="pop-titulo"><b>{que}</b> está en el programa completo</h3>
                  <p>Tu progreso se mantiene. Al pasar, se cancela tu Club y se te descuenta lo que pagaste del último mes.</p>
                </div>
                <div className="pop-botones">
                  <Link href="/planes#pagar" className="btn" onClick={cerrar}>Pasar al programa completo <Icon nombre="derecha" /></Link>
                  <button type="button" className="btn-sec" onClick={() => setAgenda(true)}><Icon nombre="calendario" /> Agendar llamada</button>
                </div>
                <p className="pop-nota">Pago seguro con Stripe</p>
              </>
            )}
          </div>
        </div>
      )}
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
