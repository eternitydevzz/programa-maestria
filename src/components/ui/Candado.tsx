// Candado en el centro de una portada (§2.1): por tiempo, solo el candado; por plan, el candado y debajo, en
// pequeño, «Incluido en el programa completo» (Cristian, 30 oct). Misma estética en los dos.
import { Icon } from "@/components/Icon";

export function Candado({ motivo }: { motivo: "tiempo" | "plan" }) {
  return motivo === "plan" ? (
    <div className="candado">
      <Icon nombre="candado" />
      <small>Incluido en el programa completo</small>
    </div>
  ) : (
    <div className="candado" role="img" aria-label="Cerrado por ahora">
      <Icon nombre="candado" />
    </div>
  );
}
