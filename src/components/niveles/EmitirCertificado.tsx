"use client";
// Panel → ficha del alumno: emitir a mano el certificado de un nivel (plan §9 Fase 8: «el admin puede emitir a
// mano»). Va dentro de la ficha (.z-panel: .acciones, .campo). Le llega como si subiera: notificación y email 22.
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { emitirCertificado } from "@/lib/acciones/niveles";
import { CLAVES_NIVEL, type ClaveNivel } from "@/lib/niveles/insignias";
import type { FilaNivel } from "@/lib/niveles/niveles";

export function EmitirCertificado({ alumno, nombre, tiene, tabla, femenino }: { alumno: string; nombre: string; tiene: ClaveNivel[]; tabla: FilaNivel[]; femenino: boolean }) {
  const router = useRouter();
  const faltan = CLAVES_NIVEL.filter((c) => !tiene.includes(c));
  const [nivel, setNivel] = useState<ClaveNivel | "">(faltan[0] ?? "");
  const [aviso, setAviso] = useState("");
  const [haciendo, empezar] = useTransition();
  const nombreDe = (c: ClaveNivel) => {
    const f = tabla.find((n) => n.nivel === c);
    return f ? (femenino ? f.f : f.m) : c;
  };
  const emitir = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nivel || !confirm(`¿Emitir a ${nombre} el certificado de ${nombreDe(nivel)}? Le llega la notificación y el email.`)) return;
    empezar(async () => {
      const r = await emitirCertificado(alumno, nivel);
      setAviso(!r.ok ? r.error.mensaje : r.datos.nuevo ? `Certificado de ${nombreDe(nivel)} emitido.` : "Ya tenía ese certificado.");
      if (r.ok) router.refresh();
    });
  };
  return (
    <div className="niv-emitir">
      <span className="mono">Certificados</span>
      <p className="nota">{tiene.length ? `Tiene: ${tiene.map(nombreDe).join(", ")}.` : "Aún no tiene certificados."}</p>
      {faltan.length > 0 && (
        <form className="acciones" onSubmit={emitir}>
          <label className="campo">Emitir a mano
            <select value={nivel} onChange={(e) => setNivel(e.target.value as ClaveNivel)}>
              {faltan.map((c) => <option key={c} value={c}>{nombreDe(c)}</option>)}
            </select>
          </label>
          <button type="submit" className="btn" disabled={haciendo || !nivel}>{haciendo ? "Emitiendo…" : "Emitir certificado"}</button>
        </form>
      )}
      {aviso && <p className="panel-aviso" role="status">{aviso}</p>}
    </div>
  );
}
