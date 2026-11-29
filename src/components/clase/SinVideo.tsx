// Hueco del vídeo de una clase publicada que todavía no tiene vídeo (o un recurso sin archivo). Antes pintaba un ▶ grande
// que no hacía nada y parecía un vídeo roto (hallazgo del 27 nov: 173 de 204 clases publicadas sin vídeo). Ahora dice
// claramente que llega pronto. Sin hooks: vale en servidor y en cliente.
import type { ReactNode } from "react";
import { Icon } from "@/components/Icon";

type Props = { tipo: "grabada" | "recurso" | string; duracion: number | null; portada: ReactNode };

export function SinVideo({ tipo, duracion, portada }: Props) {
  const recurso = tipo === "recurso";
  const etiqueta = `${recurso ? "Recurso" : "Clase grabada"}${duracion ? ` · ${duracion} min` : ""}`;
  const titulo = recurso ? "El archivo de este recurso llega pronto" : "El vídeo de esta clase llega pronto";
  return (
    <div className="video sin-video">
      {portada}
      <div className="sin-video-aviso" role="status">
        <span className="sin-video-icono" aria-hidden="true"><Icon nombre="reloj" /></span>
        <strong>{titulo}</strong>
        <span>Te avisamos cuando esté. Mientras tanto, sigue con el resto de la clase.</span>
      </div>
      <div className="pie"><span>{etiqueta}</span></div>
    </div>
  );
}
