// «Antes de empezar» (pieza 2, 27 nov; mejoras 5 y 5b, 1 dic): sale en lugar de la plataforma hasta que el alumno (Club o
// completo) contesta las 10 preguntas con sus datos y DNI, firma su contrato, ve el vídeo de bienvenida, recibe el grupo
// de WhatsApp y ve lo de su agencia. La foto la pide después la Puerta de (plataforma)/layout.tsx.
import type { EstadoOnboarding } from "@/lib/datos/onboarding";
import type { Paso } from "@/lib/onboarding/estado";
import { PasoAgencia } from "./PasoAgencia";
import { PasoContrato } from "./PasoContrato";
import { PasoGrupo } from "./PasoGrupo";
import { PasoPreguntas } from "./PasoPreguntas";
import { PasoVideo } from "./PasoVideo";

const PASOS: { paso: Paso; nombre: string }[] = [
  { paso: "preguntas", nombre: "Tus respuestas" }, { paso: "contrato", nombre: "Tu contrato" }, { paso: "video", nombre: "Bienvenida" },
  { paso: "grupo", nombre: "Comunidad" }, { paso: "agencia", nombre: "Tu agencia" },
];

export function AntesDeEmpezar({ estado, nombre }: { estado: EstadoOnboarding; nombre: string }) {
  const actual = Math.max(0, PASOS.findIndex((p) => p.paso === estado.paso));
  return (
    <section className="antes pd-vidrio pd-entra" aria-labelledby="antes-titulo">
      <span className="pd-etiqueta">Antes de empezar</span>
      <h1 id="antes-titulo">{actual === 0 ? `Te damos la bienvenida, ${nombre.split(" ")[0]}` : PASOS[actual].nombre}</h1>
      <ol className="antes-pasos" aria-label="Pasos">
        {PASOS.map((p, i) => (
          <li key={p.paso} className={i < actual ? "hecho" : i === actual ? "actual" : undefined} aria-current={i === actual ? "step" : undefined}>
            <b>{i + 1}</b> {p.nombre}
          </li>
        ))}
      </ol>
      {estado.paso === "preguntas" && <PasoPreguntas datos={estado.datos} nombre={nombre} whatsapp={estado.whatsappConocido} eligePrograma={estado.eligePrograma} />}
      {estado.paso === "contrato" && estado.texto && estado.anexo && estado.datos && (
        <PasoContrato texto={estado.texto} anexo={estado.anexo} nombreCompleto={estado.datos.nombre_completo} />
      )}
      {estado.paso === "video" && <PasoVideo url={estado.videoUrl} />}
      {estado.paso === "grupo" && <PasoGrupo url={estado.grupoUrl} club={!estado.eligePrograma} />}
      {estado.paso === "agencia" && <PasoAgencia />}
    </section>
  );
}
