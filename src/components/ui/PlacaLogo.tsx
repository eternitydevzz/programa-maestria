// Logo sobre placa blanca (placaLogo() de la Biblioteca, web/logos.js): con imagen, con una letra de color o con
// el SVG de la marca pintado en su color (máscara).
import type { CSSProperties } from "react";

export type Logo = { nombre: string; img?: string; letra?: string; color?: string; svg?: string };

export function PlacaLogo({ logo, peque = false }: { logo: Logo; peque?: boolean }) {
  return (
    <span className={`placa-logo${peque ? " peque" : ""}`} title={logo.nombre}>
      {logo.img ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo.img} alt="" />
      ) : logo.letra ? (
        <b style={{ color: logo.color }}>{logo.letra}</b>
      ) : (
        <i style={{ "--c": logo.color, "--logo": `url(${logo.svg})` } as CSSProperties} />
      )}
    </span>
  );
}
