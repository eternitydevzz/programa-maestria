"use client";
// Vista «Drip» (§8.4): los módulos con la semana del Club y la del completo, para editar todo el calendario de una vez.
// Si un módulo tiene fecha, la fecha manda sobre las semanas (modulo_abierto en la base de datos).
import { CampoSemana } from "./Detalle";
import type { usePanel } from "./usePanel";

export function TablaDrip({ panel }: { panel: ReturnType<typeof usePanel> }) {
  return (
    <>
    <p className="ayuda-ed">Al cambiar el orden de los módulos, las semanas se recalculan solas: los 6 primeros en la semana 1 y luego uno por semana. Aquí puedes ajustarlas a mano.</p>
    <div className="envoltura-tabla glass">
      <table className="tabla drip">
        <thead>
          <tr>
            <th className="oc">Orden</th><th>Módulo</th><th className="oc">Clases</th>
            <th>Club: semana</th><th>Completo: semana</th><th className="oc">Fecha</th><th>Visible</th>
          </tr>
        </thead>
        <tbody>
          {panel.lista.map((m, i) => {
            const n = m.grupos.reduce((s, g) => s + g.clases.length, 0);
            return (
              <tr key={m.id} className={m.oculto ? "oculto" : undefined}>
                <td className="oc">{i + 1}</td>
                <td><span className="mono">{m.codigo}</span> {m.titulo}</td>
                <td className="oc">{n || <span className="tipo gris">Próximamente</span>}</td>
                <td><CampoSemana etiqueta={`${m.titulo}: semana del Club`} valor={m.dripMembresia} alGuardar={(s) => panel.cambiarModulo(m.id, { dripMembresia: s }, "Drip del Club")} /></td>
                <td><CampoSemana etiqueta={`${m.titulo}: semana del completo`} valor={m.dripCompleto} alGuardar={(s) => panel.cambiarModulo(m.id, { dripCompleto: s }, "Drip del completo")} /></td>
                <td className="oc">
                  <input
                    type="date" aria-label={`${m.titulo}: fecha de apertura (opcional)`} value={m.desbloqueoFecha ?? ""}
                    onChange={(e) => panel.cambiarModulo(m.id, { desbloqueoFecha: e.target.value || null }, "Fecha de desbloqueo")}
                  />
                </td>
                <td>
                  <button
                    type="button" role="switch" className="sw" aria-checked={!m.oculto} aria-label={`${m.titulo}: visible para los alumnos`}
                    onClick={() => panel.cambiarModulo(m.id, { oculto: !m.oculto }, m.oculto ? "Mostrar módulo" : "Ocultar módulo")}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
    </>
  );
}
