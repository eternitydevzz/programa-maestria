// Barra de experiencia hacia el siguiente nivel (plan §7.3): «Eres Maga · 1.420 puntos» y «1.420 / 1.800 · te faltan
// 380 puntos para Maestra». Antes de 300, «Curioso» / «Curiosa» (el nivel de entrada, 2 nov). El texto de lo que falta es el del ranking (textoFalta, B1).
import { BarraProgreso } from "@/components/ui/BarraProgreso";
import { porcentajeNivel, type FilaNivel } from "@/lib/niveles/niveles";
import { cifra, textoFalta, type MiNivel } from "@/lib/ranking";
import { nombreCurioso } from "@/lib/niveles/insignias";

export function BarraNivel({ nivel, tabla, femenino = false }: { nivel: MiNivel; tabla: FilaNivel[]; femenino?: boolean }) {
  const pct = porcentajeNivel(tabla, nivel.nivel, nivel.puntos, nivel.siguiente_puntos);
  return (
    <div className="camino-txt">
      <h3>{nivel.nombre ? `Eres ${nivel.nombre} · ${cifra(nivel.puntos)} puntos` : `Eres ${nombreCurioso(femenino)} · ${cifra(nivel.puntos)} puntos`}</h3>
      <p>{textoFalta(nivel)}.</p>
      <BarraProgreso valor={pct} etiqueta={nivel.siguiente ? `Hacia ${nivel.siguiente}` : "Nivel más alto"} />
    </div>
  );
}
