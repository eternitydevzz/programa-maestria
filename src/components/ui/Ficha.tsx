// Ficha de una herramienta o guía (.g-ficha de la Biblioteca): filas «nombre → valor» con su icono
import type { ReactNode } from "react";
import { Icon, type NombreIcono } from "@/components/Icon";

export type FilaFicha = { nombre: string; valor: ReactNode; icono?: NombreIcono };

export function Ficha({ titulo, filas, id = "ficha" }: { titulo?: string; filas: FilaFicha[]; id?: string }) {
  if (!filas.length) return null;
  return (
    <section id={id} className="g-ficha glass">
      <span className="g-etq g-etq-pastilla">Ficha</span>
      {titulo && <h2>{titulo}</h2>}
      <dl>
        {filas.map((f) => (
          <div key={f.nombre}>
            <dt>
              <i>
                <Icon nombre={f.icono ?? "libro"} />
              </i>
              {f.nombre}
            </dt>
            <dd>{f.valor}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
