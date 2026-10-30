"use client";
// Abre el portal de Stripe (tarjeta, facturas, cambiar mensual/anual, cancelar al final del periodo)
import { useState } from "react";

export function GestionarPago({ principal = false }: { principal?: boolean }) {
  const [aviso, setAviso] = useState("");
  const [abriendo, setAbriendo] = useState(false);
  const abrir = async () => {
    setAbriendo(true);
    setAviso("");
    const r = (await fetch("/api/pago/portal", { method: "POST" }).then((x) => x.json()).catch(() => null)) as { ok: boolean; datos?: { url: string }; error?: { mensaje: string } } | null;
    if (r?.ok && r.datos?.url) return window.location.assign(r.datos.url);
    setAviso(r?.error?.mensaje ?? "No hemos podido abrir la gestión del pago.");
    setAbriendo(false);
  };
  return (
    <>
      <button type="button" className={principal ? "btn" : "btn-sec"} onClick={abrir} disabled={abriendo}>{abriendo ? "Abriendo…" : "Gestionar pago"}</button>
      {aviso && <p className="panel-aviso" role="status">{aviso}</p>}
    </>
  );
}
