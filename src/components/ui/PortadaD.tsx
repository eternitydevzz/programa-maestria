// Portada en estilo D (Cristian, 2 y 3 nov: «Branding del resto de pantallas», sin bocetos): lienzo azul noche con
// aurora y rejilla (premium.css), etiqueta, titular con una parte resaltada y texto. «derecha»: algo útil al lado.
import type { ReactNode } from "react";

type Props = { etiqueta: string; titulo: string; resalta?: string; texto?: string; derecha?: ReactNode };

export function PortadaD({ etiqueta, titulo, resalta, texto, derecha }: Props) {
  return (
    <section className={`pd-lienzo portada-d pd-entra${derecha ? " con-derecha" : ""}`}>
      <div className="pd-aurora" aria-hidden="true"><i /><i /><i /></div><div className="pd-rejilla" aria-hidden="true" />
      <div className="pdd-texto">
        <span className="pd-etiqueta">{etiqueta}</span>
        <h1 className="pd-titular">{titulo}{resalta && <> <em>{resalta}</em></>}</h1>
        {texto && <p className="pd-sub">{texto}</p>}
      </div>
      {derecha && <div className="pdd-derecha">{derecha}</div>}
    </section>
  );
}
