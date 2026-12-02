"use client";
// Interruptor del popup «el directo empieza en 10 min» (mejora 8), dentro del engranaje del Calendario. Solo el admin.
// Empieza apagado (migración 202612021200); lee su valor al abrirse el engranaje.
import { useEffect, useState, useTransition } from "react";
import { guardarAvisoDirecto, leerAvisoDirecto } from "@/lib/acciones/avisos-ajustes";

export function InterruptorDirecto() {
  const [si, setSi] = useState<boolean | null>(null);
  const [aviso, setAviso] = useState("");
  const [ocupado, empezar] = useTransition();
  useEffect(() => { void leerAvisoDirecto().then((r) => (r.ok ? setSi(r.datos) : setAviso(r.error.mensaje))); }, []);
  const cambiar = () => empezar(async () => {
    const nuevo = !si;
    const r = await guardarAvisoDirecto(nuevo);
    if (r.ok) setSi(nuevo); else setAviso(r.error.mensaje);
  });
  return (
    <div className="campo">
      <span>Popup del directo</span>
      <div className="opciones-ed">
        <button type="button" className="opcion-ed plan" aria-pressed={si === true} disabled={ocupado || si === null} onClick={cambiar}>
          <i /><b>Avisar 10 min antes</b><small>{si === null ? "Cargando…" : si ? "Encendido: sale un popup con «Unirme» a quien ve el Calendario" : "Apagado: no sale ningún popup"}</small>
        </button>
      </div>
      {aviso && <small className="aviso-ed">{aviso}</small>}
    </div>
  );
}
