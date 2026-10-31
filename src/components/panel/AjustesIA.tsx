"use client";
// Formulario de Ajustes → Maestro, Simulador e IA (maqueta panel-gestion.html?tab=ajustes: .lista-aj y .fila-aj).
// Valida lo mismo que el servidor antes de enviar.
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { guardarAjustesIA } from "@/lib/acciones/ajustes-ia";
import { esquemaAjustesIA, MODELOS_IA, nombreModelo, type AjustesIA } from "@/lib/panel/ajustes-ia";

const MODELOS: { clave: "ia_modelo_generar" | "ia_modelo_maestro" | "ia_modelo_simulador" | "ia_modelo_prerevision"; texto: string }[] = [
  { clave: "ia_modelo_maestro", texto: "Maestro (tutoría)" },
  { clave: "ia_modelo_generar", texto: "Generar con IA (panel)" },
  { clave: "ia_modelo_prerevision", texto: "Pre-revisión de entregables" },
  { clave: "ia_modelo_simulador", texto: "Simulador de ventas" },
];

export function AjustesIAForm({ inicial }: { inicial: AjustesIA }) {
  const router = useRouter();
  const [v, setV] = useState(inicial);
  const [aviso, setAviso] = useState("");
  const [guardando, empezar] = useTransition();
  const numero = (s: string) => (s.trim() === "" ? Number.NaN : Number(s.replace(",", ".")));

  const guardar = (e: React.FormEvent) => {
    e.preventDefault();
    const x = esquemaAjustesIA.safeParse(v);
    if (!x.success) return setAviso(x.error.issues[0]?.message ?? "Revisa los valores.");
    empezar(async () => {
      const r = await guardarAjustesIA(x.data);
      setAviso(!r.ok ? r.error.mensaje : r.datos.cambiados ? "Guardado ✓ Se usa desde la siguiente llamada." : "No había cambios.");
      if (r.ok) router.refresh();
    });
  };

  return (
    <form className="t glass aj-ia" onSubmit={guardar}>
      <span className="mono">Maestro, Simulador e IA</span>
      <div className="lista-aj">
        <label className="fila-aj">Usos de IA al día · Club
          <input type="number" inputMode="numeric" min={0} max={500} value={Number.isNaN(v.maestro_usos_dia.membresia) ? "" : v.maestro_usos_dia.membresia}
            onChange={(e) => setV((x) => ({ ...x, maestro_usos_dia: { ...x.maestro_usos_dia, membresia: numero(e.target.value) } }))} /></label>
        <label className="fila-aj">Usos de IA al día · Completo
          <input type="number" inputMode="numeric" min={0} max={500} value={Number.isNaN(v.maestro_usos_dia.completo) ? "" : v.maestro_usos_dia.completo}
            onChange={(e) => setV((x) => ({ ...x, maestro_usos_dia: { ...x.maestro_usos_dia, completo: numero(e.target.value) } }))} /></label>
        <label className="fila-aj">Llamadas del Simulador al día · Completo
          <input type="number" inputMode="numeric" min={0} max={500} value={Number.isNaN(v.simulador_llamadas_dia) ? "" : v.simulador_llamadas_dia}
            onChange={(e) => setV((x) => ({ ...x, simulador_llamadas_dia: numero(e.target.value) }))} /></label>
        <label className="fila-aj">Parecido mínimo para usar una respuesta guardada (0 a 1)
          <input type="number" inputMode="decimal" min={0} max={1} step={0.05} value={Number.isNaN(v.maestro_umbral_texto) ? "" : v.maestro_umbral_texto}
            onChange={(e) => setV((x) => ({ ...x, maestro_umbral_texto: numero(e.target.value) }))} /></label>
      </div>
      <span className="mono">Modelo de cada herramienta</span>
      <div className="lista-aj">
        {MODELOS.map((m) => (
          <label key={m.clave} className="fila-aj">{m.texto}
            <select value={v[m.clave]} onChange={(e) => setV((x) => ({ ...x, [m.clave]: e.target.value }))}>
              {!MODELOS_IA.includes(v[m.clave]) && <option value={v[m.clave]}>{v[m.clave]} (sin precio)</option>}
              {MODELOS_IA.map((id) => <option key={id} value={id}>{nombreModelo(id)}</option>)}
            </select>
          </label>
        ))}
      </div>
      <p className="nota">Solo salen los modelos con precio en la tabla de costes: así el gasto de Panel → IA siempre cuadra.</p>
      <div className="fila-botones">
        <button type="submit" className="btn" disabled={guardando}>{guardando ? "Guardando…" : "Guardar"}</button>
        {aviso && <p className="panel-aviso" role="status">{aviso}</p>}
      </div>
    </form>
  );
}
