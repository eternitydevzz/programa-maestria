// Aviso «Ojo:» en naranja dentro de una guía o clase (.g-aviso de la Biblioteca)
import type { ReactNode } from "react";
import { Icon } from "@/components/Icon";

export function Aviso({ children }: { children: ReactNode }) {
  return (
    <div className="g-aviso" role="note">
      <i>
        <Icon nombre="aviso" />
      </i>
      <p>
        <b>Ojo:</b> {children}
      </p>
    </div>
  );
}
