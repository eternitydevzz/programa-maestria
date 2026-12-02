"use client";
// Panel → Canjes (mejora 16): los pendientes arriba para aprobar (⭐ al alumno) o rechazar (vuelve su saldo). Solo admin.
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
  const fila = (c: Canje, botones: boolean) => (
    <li key={c.id}>
      <span className="o4-fila">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {c.foto ? <img className="o4-av" src={c.foto} alt="" width={40} height={40} /> : <span className="o4-av" aria-hidden="true">{(c.alumno ?? "A").slice(0, 1)}</span>}
        <span><b>{c.alumno}</b><small>{nombrePremio(c.premio, c.opcion)} · {c.puntos.toLocaleString("es-ES", { useGrouping: "always" })} puntos · {new Date(c.fecha).toLocaleDateString("es-ES", { day: "numeric", month: "short" })}</small></span>
      </span>
      {botones
        ? <div className="o4-botones"><button type="button" className="si" disabled={ocupado} onClick={() => revisar(c, true)}>Aprobar</button><button type="button" className="mal" disabled={ocupado} onClick={() => revisar(c, false)}>Rechazar</button></div>
        : <span className={`o4-etq ${c.estado === "aprobado" ? "ok" : "mal"}`}>{c.estado === "aprobado" ? "Aprobado" : "Rechazado"}</span>}
    </li>
  );
  const pendientes = canjes.filter((c) => c.estado === "pendiente");
  return (
    <div className="o4">
      <section className="o4-tarjeta solido">
        <h2>Pendientes <span className="o4-etq aviso">{pendientes.length}</span></h2>
        {aviso && <p className="login-error" role="alert">{aviso}</p>}
        {!pendientes.length && <p className="o4-vacio">No hay canjes pendientes.</p>}
        <ul className="o4-lista">{pendientes.map((c) => fila(c, true))}</ul>
      </section>
      <section className="o4-tarjeta solido">
        <h2>Revisados</h2>
        <ul className="o4-lista">{canjes.filter((c) => c.estado !== "pendiente").map((c) => fila(c, false))}</ul>
      </section>
    </div>
  );
}
