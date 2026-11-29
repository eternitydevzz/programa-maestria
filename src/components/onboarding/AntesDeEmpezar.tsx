// «Antes de empezar» (pieza 2, 27 nov): sale en lugar de la plataforma hasta que el alumno mete sus datos, firma su
// contrato (solo el completo, Grupal o VIP) y ve lo de su agencia. La coloca la Puerta de (plataforma)/layout.tsx.
import type { EstadoOnboarding } from "@/lib/datos/onboarding";
import { PasoAgencia } from "./PasoAgencia";
import { PasoContrato } from "./PasoContrato";
import { PasoDatos } from "./PasoDatos";

export function AntesDeEmpezar({ estado, nombre }: { estado: EstadoOnboarding; nombre: string }) {
  const pasos = estado.firmaContrato ? ["Tus datos", "Tu contrato", "Tu agencia"] : ["Tus datos", "Tu agencia"];
  const actual = estado.paso === "datos" ? 0 : estado.paso === "contrato" ? 1 : pasos.length - 1;
  return (
    <section className="antes pd-vidrio pd-entra" aria-labelledby="antes-titulo">
      <span className="pd-etiqueta">Antes de empezar</span>
      <h1 id="antes-titulo">{actual === 0 ? `Te damos la bienvenida, ${nombre.split(" ")[0]}` : pasos[actual]}</h1>
      <ol className="antes-pasos" aria-label="Pasos">
        {pasos.map((p, i) => (
          <li key={p} className={i < actual ? "hecho" : i === actual ? "actual" : undefined} aria-current={i === actual ? "step" : undefined}>
            <b>{i + 1}</b> {p}
          </li>
        ))}
      </ol>
      {estado.paso === "datos" && <PasoDatos datos={estado.datos} nombre={nombre} whatsapp={estado.whatsappConocido} eligePrograma={estado.firmaContrato} />}
      {estado.paso === "contrato" && estado.texto && estado.anexo && estado.datos && (
        <PasoContrato texto={estado.texto} anexo={estado.anexo} nombreCompleto={estado.datos.nombre_completo} />
      )}
      {estado.paso === "agencia" && <PasoAgencia />}
    </section>
  );
}
