"use client";
// Panel → Canjes (mejora 16): los pendientes arriba para aprobar (⭐ al alumno) o rechazar (vuelve su saldo). Solo admin.
// Rebranding (Cristian, 5 dic; maqueta panel-canjes-v2.html): cada pendiente como un vale (premio, alumno y el sello con
// los puntos) y los revisados en una línea de tiempo con filtro.
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { revisarCanje } from "@/lib/acciones/oleada4";
import type { Canje } from "@/lib/datos/oleada4";
import { nombrePremio } from "@/lib/canjes/premios";

export function CanjesEquipo({ canjes }: { canjes: Canje[] }) {
  const router = useRouter();
  const [aviso, setAviso] = useState("");
  const [ocupado, empezar] = useTransition();
  const revisar = (c: Canje, si: boolean) => {
    if (!si && !confirm(`¿Rechazar el canje de ${c.alumno}? Sus ${c.puntos} puntos vuelven a su saldo.`)) return;
    empezar(async () => {
      const r = await revisarCanje(c.id, si);
      setAviso(r.ok ? "" : r.error.mensaje);
      if (r.ok) router.refresh();
    });
  };
  const [filtro, setFiltro] = useState<"todos" | "aprobado" | "rechazado">("todos");
  const cifra = (n: number) => n.toLocaleString("es-ES", { useGrouping: "always" });
  const dia = (iso: string) => new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
  const cara = (c: Canje) => (
    // eslint-disable-next-line @next/next/no-img-element
    c.foto ? <img className="o4-av" src={c.foto} alt="" width={32} height={32} /> : <span className="o4-av" aria-hidden="true">{(c.alumno ?? "A").slice(0, 1)}</span>
  );
  const pendientes = canjes.filter((c) => c.estado === "pendiente");
  const revisados = canjes.filter((c) => c.estado !== "pendiente");
  const vistos = revisados.filter((c) => filtro === "todos" || c.estado === filtro);
  return (
    <div className="o4 cj">
      {aviso && <p className="login-error" role="alert">{aviso}</p>}
      <h2 className="cj-tit">Por aprobar · {pendientes.length}</h2>
      {!pendientes.length && <p className="o4-vacio">No hay canjes pendientes.</p>}
      {pendientes.map((c) => (
        <article key={c.id} className="cj-vale">
          <div className="cj-izq">
            <span className="mono">Premio · pedido el {dia(c.fecha)}</span>
            <h3>{nombrePremio(c.premio, c.opcion)}</h3>
            <span className="cj-quien">{cara(c)}{c.alumno}</span>
          </div>
          <div className="cj-der">
            <span className="cj-sello"><b>{cifra(c.puntos)}</b><small>puntos</small></span>
            <button type="button" className="btn" disabled={ocupado} onClick={() => revisar(c, true)}>Aprobar y dar ⭐</button>
            <button type="button" className="btn-sec rojo" disabled={ocupado} onClick={() => revisar(c, false)}>Rechazar</button>
          </div>
        </article>
      ))}
      <h2 className="cj-tit">Revisados</h2>
      <div className="cj-filtros" role="group" aria-label="Filtrar revisados">
        {([["todos", "Todos", revisados.length], ["aprobado", "Aprobados", revisados.filter((c) => c.estado === "aprobado").length], ["rechazado", "Rechazados", revisados.filter((c) => c.estado === "rechazado").length]] as const).map(([id, etq, n]) => (
          <button key={id} type="button" aria-pressed={filtro === id} onClick={() => setFiltro(id)}>{etq}<span>{n}</span></button>
        ))}
      </div>
      {!vistos.length ? <p className="o4-vacio">Todavía no hay canjes revisados.</p> : (
        <ul className="cj-linea">
          {vistos.map((c) => (
            <li key={c.id} className={c.estado}>
              <span><b>{c.alumno} · {nombrePremio(c.premio, c.opcion)}</b><small>{cifra(c.puntos)} puntos · {dia(c.fecha)}{c.estado === "rechazado" ? " · se le devolvieron" : ""}</small></span>
              <span className={`o4-etq ${c.estado === "aprobado" ? "ok" : "mal"}`}>{c.estado === "aprobado" ? "Aprobado" : "Rechazado"}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
