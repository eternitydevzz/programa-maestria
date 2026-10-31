"use client";
// Panel → Ajustes → Niveles (plan §9 Fase 8: «nombres, puntos y requisitos editables en el panel»): los 5 niveles en
// su orden, con el nombre en masculino y en femenino, los puntos y los requisitos extra (entregables aprobados en el
// completo, días desde el alta en el Club). Valida lo mismo que el servidor (esquemaNiveles). Va dentro de .z-panel.
import { useState, useTransition } from "react";
import { guardarNiveles } from "@/lib/acciones/niveles";
import { esquemaNiveles, type FilaNivel } from "@/lib/niveles/niveles";
import { Insignia } from "./Insignia";

type Campo = "m" | "f" | "puntos" | "entregables_completo" | "dias_club";

export function AjustesNiveles({ tabla }: { tabla: FilaNivel[] }) {
  const [filas, setFilas] = useState(tabla);
  const [aviso, setAviso] = useState("");
  const [guardando, empezar] = useTransition();
  const cambiar = (i: number, campo: Campo, valor: string) => {
    setAviso("");
    setFilas((fs) => fs.map((f, j) => {
      if (j !== i) return f;
      if (campo === "m" || campo === "f") return { ...f, [campo]: valor };
      const n = valor === "" ? undefined : Number(valor);
      return { ...f, [campo]: n };
    }));
  };
  const guardar = (e: React.FormEvent) => {
    e.preventDefault();
    const x = esquemaNiveles.safeParse(filas);
    if (!x.success) return setAviso(x.error.issues[0]?.message ?? "Revisa la tabla.");
    empezar(async () => {
      const r = await guardarNiveles(x.data);
      setAviso(r.ok ? "Guardado ✓ Se aplica desde los siguientes puntos de cada alumno." : r.error.mensaje);
    });
  };
  const numero = (i: number, campo: Campo, valor: number | undefined, etiqueta: string) => (
    <label className="campo">{etiqueta}<input type="number" inputMode="numeric" min={0} value={valor ?? ""} onChange={(e) => cambiar(i, campo, e.target.value)} /></label>
  );
  return (
    <form className="niv-ajustes t glass" onSubmit={guardar}>
      <span className="mono">Niveles y certificados</span>
      <p className="nota">Antes del primer nivel, el alumno no tiene nivel. Los certificados ya emitidos no cambian.</p>
      {filas.map((f, i) => (
        <fieldset key={f.nivel} className="niv-fila">
          <legend><Insignia clave={f.nivel} tam={34} />{f.m}</legend>
          <label className="campo">Nombre (él)<input value={f.m} maxLength={30} onChange={(e) => cambiar(i, "m", e.target.value)} /></label>
          <label className="campo">Nombre (ella)<input value={f.f} maxLength={30} onChange={(e) => cambiar(i, "f", e.target.value)} /></label>
          {numero(i, "puntos", f.puntos, "Puntos")}
          {numero(i, "entregables_completo", f.entregables_completo, "Entregables aprobados (completo)")}
          {numero(i, "dias_club", f.dias_club, "Días desde el alta (Club)")}
        </fieldset>
      ))}
      <div className="fila-botones">
        <button type="submit" className="btn" disabled={guardando}>{guardando ? "Guardando…" : "Guardar niveles"}</button>
        {aviso && <p className="panel-aviso" role="status">{aviso}</p>}
      </div>
    </form>
  );
}
