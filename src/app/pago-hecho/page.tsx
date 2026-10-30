import type { Metadata } from "next";
import { CajaAcceso } from "@/components/acceso/Caja";

export const metadata: Metadata = { title: "Pago recibido" };

// Vuelta de Stripe. La cuenta la crea el webhook (no esta página): aquí solo se explica qué pasa ahora.
export default function PagoHecho() {
  return (
    <CajaAcceso titulo="Pago recibido" texto="Te llega un email para crear tu contraseña. Si no lo ves en 5 minutos, mira en spam.">
      <p className="login-nota">Si ya tenías cuenta, entra como siempre: tu plan ya está actualizado.</p>
    </CajaAcceso>
  );
}
