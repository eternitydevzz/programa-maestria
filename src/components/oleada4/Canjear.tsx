"use client";
// Canjear puntos (mejora 16): saldo para canjear (los puntos ganados no bajan nunca), los 4 premios y mis canjes.
// Cada canje queda pendiente hasta que el equipo lo aprueba (⭐ al aprobar; si lo rechaza, vuelve el saldo).
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { canjearPremio } from "@/lib/acciones/oleada4";
import type { Canje } from "@/lib/datos/oleada4";
import { PREMIOS, nombrePremio } from "@/lib/canjes/premios";

const cifra = (n: number) => n.toLocaleString("es-ES", { useGrouping: "always" });   // «1.500», no «1500»
const ESTADO = { pendiente: ["Pendiente", "aviso"], aprobado: ["Aprobado ⭐", "ok"], rechazado: ["Rechazado: puntos devueltos", "mal"] } as const;

export function Canjear({ saldo, ganados, estrellas, canjes, bloqueados = [] }: { saldo: number; ganados: number; estrellas: number; canjes: Canje[]; bloqueados?: string[] }) {
  const router = useRouter();
  const [opcion, setOpcion] = useState<"claude_pro" | "club">("claude_pro");
  const [aviso, setAviso] = useState("");
  const [hecho, setHecho] = useState("");
  const [ocupado, empezar] = useTransition();
  const canjear = (premio: string, puntos: number) => {
    if (!confirm(`¿Canjear ${cifra(puntos)} puntos por «${nombrePremio(premio, premio === "pro_club_2000" ? opcion : null)}»?`)) return;
    empezar(async () => {
      const r = await canjearPremio(premio, premio === "pro_club_2000" ? opcion : null);
      if (!r.ok) { setAviso(r.error.mensaje); setHecho(""); return; }
      setAviso(""); setHecho("¡Canje enviado! El equipo lo revisa y te escribe para darte tu premio.");
      router.refresh();
    });
  };
  return (
    <div className="o4">
      <div className="o4-cab solido">
        <div><span className="mono">Canjear puntos</span><h1>Cambia tus puntos por premios</h1>
          <p>Canjear no te baja de nivel ni en el ranking: solo gasta tu saldo para canjear. Cada canje aprobado te da ⭐ una estrella.</p></div>
      </div>
      <div className="o4-saldo">
        <div className="solido"><small>Saldo para canjear</small><b>{cifra(saldo)}</b></div>
        <div className="solido"><small>Puntos ganados</small><b>{cifra(ganados)}</b></div>
        <div className="solido"><small>Estrellas</small><b>⭐ {estrellas}</b></div>
      </div>
      {aviso && <p className="login-error" role="alert">{aviso}</p>}
      {hecho && <p className="guardado" role="status">{hecho}</p>}
      <div className="o4-premios">
        {PREMIOS.map((p) => (
          <section key={p.id} className="o4-premio solido">
            <span className="precio">{cifra(p.puntos)} puntos</span>
            <h3>{p.titulo}</h3>
            {p.id === "pro_club_2000" && !bloqueados.includes(p.id) && (
              <div className="o4-fila" role="radiogroup" aria-label="Elige el mes gratis">
                {(["claude_pro", "club"] as const).map((o) => (
                  <label key={o} className="o4-fila"><input type="radio" name="opcion" checked={opcion === o} onChange={() => setOpcion(o)} /> {o === "claude_pro" ? "Claude Pro" : "Club Maestria"}</label>
                ))}
              </div>
            )}
            {/* Rebranding (3 dic): cuánto le falta, de un vistazo (el número va en el botón) */}
            {!bloqueados.includes(p.id) && saldo < p.puntos && (
              <span className="o4-avance" aria-hidden="true"><i style={{ width: `${Math.max(0, Math.round((saldo / p.puntos) * 100))}%` }} /></span>
            )}
            {bloqueados.includes(p.id)
              ? <span className="o4-etq ok">Ya canjeado ✓</span>
              : <button type="button" className="btn" disabled={ocupado || saldo < p.puntos} onClick={() => canjear(p.id, p.puntos)}>
                  {saldo < p.puntos ? `Te faltan ${cifra(p.puntos - saldo)}` : "Canjear"}
                </button>}
          </section>
        ))}
      </div>
      <section className="o4-tarjeta solido">
        <h2>Mis canjes</h2>
        {!canjes.length && <p className="o4-vacio">Todavía no has canjeado nada.</p>}
        <ul className="o4-lista">
          {canjes.map((c) => (
            <li key={c.id}><span><b>{nombrePremio(c.premio, c.opcion)}</b><small>{cifra(c.puntos)} puntos · {new Date(c.fecha).toLocaleDateString("es-ES", { day: "numeric", month: "short" })}</small></span>
              <span className={`o4-etq ${ESTADO[c.estado][1]}`}>{ESTADO[c.estado][0]}</span></li>
          ))}
        </ul>
      </section>
    </div>
  );
}
