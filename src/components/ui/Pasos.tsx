"use client";
// Pasos marcables con barra «X de Y hechos · ¡Listo!» (§7.5, checklist de la clase). Quien lo usa guarda.
import { Icon } from "@/components/Icon";
import { BarraProgreso } from "./BarraProgreso";

type Props = { pasos: string[]; hechos: Set<number>; onAlternar: (i: number) => void };

export function Pasos({ pasos, hechos, onAlternar }: Props) {
  return (
    <>
      <ul className="pasos">
        {pasos.map((paso, i) => (
          <li key={i} className={hechos.has(i) ? "hecho" : undefined}>
            <button type="button" onClick={() => onAlternar(i)} aria-pressed={hechos.has(i)} aria-label={hechos.has(i) ? `Desmarcar: ${paso}` : `Marcar: ${paso}`}>
              <i aria-hidden="true">{hechos.has(i) && <Icon nombre="check" />}</i>
            </button>
            <span>{paso}</span>
          </li>
        ))}
      </ul>
      <div className="progreso-pasos">
        <span>
          {hechos.size} de {pasos.length} hechos{hechos.size === pasos.length ? " · ¡Listo!" : ""}
        </span>
        <BarraProgreso valor={pasos.length ? (hechos.size / pasos.length) * 100 : 0} etiqueta="Pasos hechos" />
      </div>
    </>
  );
}
