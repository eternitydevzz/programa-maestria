// Insignia de un nivel (maquetas/insignias.js): dibujo de game-icons.net en blanco sobre el degradado de su color.
// Apagada (gris) = aún no la tiene. Sin estado: vale en servidor y en cliente.
import { INSIGNIAS, type ClaveInsignia } from "@/lib/niveles/insignias";

export function Insignia({ clave, tam = 64, apagada = false, titulo }: { clave: ClaveInsignia; tam?: number; apagada?: boolean; titulo?: string }) {
  const n = INSIGNIAS[clave];
  const fondo = apagada ? "linear-gradient(135deg, #c9d3e3, #9aa8bf)" : `linear-gradient(135deg, rgb(${n.c1}), rgb(${n.c2}))`;
  const sombra = apagada ? "none" : `0 10px 28px -10px rgba(${n.c2}, .75), inset 0 1px 0 rgba(255, 255, 255, .45)`;
  const dibujo = Math.round(tam * 0.62);
  return (
    <span className={`insignia${apagada ? " apagada" : ""}`} style={{ width: tam, height: tam, background: fondo, boxShadow: sombra }} title={titulo} role={titulo ? "img" : undefined} aria-label={titulo}>
      <svg viewBox="0 0 512 512" width={dibujo} height={dibujo} aria-hidden="true">
        <path fill="#fff" d={n.d} />
      </svg>
    </span>
  );
}
