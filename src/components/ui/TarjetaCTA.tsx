// Tarjeta de llamada a la acción sobre azul oscuro con dos luces (§4.3: radial-gradient 85% 20% y 10% 110% sobre
// #040c2a), como la de la Biblioteca. Se queda oscura también en tema claro (§4.1).
import type { ReactNode } from "react";

export function TarjetaCTA({ titulo, texto, children }: { titulo: string; texto?: string; children: ReactNode }) {
  return (
    <div className="cta-card">
      <h3>{titulo}</h3>
      {texto && <p>{texto}</p>}
      {children}
    </div>
  );
}
