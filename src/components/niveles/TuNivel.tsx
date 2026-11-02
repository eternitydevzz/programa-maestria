// «01 · Tu nivel» de Inicio (plan §7.3, maquetas/inicio.html): su nivel y puntos, la barra hacia el siguiente y las 5
// insignias (las que no tiene, en gris). Usa las clases de inicio.css (.camino, .niveles, .credito), así que va dentro
// de .inicio. Lo coloca el director (contrato 3 del técnico §2.1). Solo para alumnos.
import Link from "next/link";
import { usuarioActual } from "@/lib/dal";
import { leerMisNiveles } from "@/lib/datos/niveles";
import { CLAVES_NIVEL } from "@/lib/niveles/insignias";
import { nombreNivel } from "@/lib/niveles/niveles";
import { cifra } from "@/lib/ranking";
import { BarraNivel } from "./BarraNivel";
import { CreditosInsignias } from "./CreditosInsignias";
import { Insignia } from "./Insignia";

export async function TuNivel({ numero = "01" }: { numero?: string }) {
  const yo = await usuarioActual();
  if (!yo || yo.rol !== "alumno") return null;
  const { tabla, nivel } = await leerMisNiveles(yo);
  if (!nivel || !tabla.length) return null;
  const femenino = yo.tratamiento === "femenino";
  const hasta = nivel.nivel ? CLAVES_NIVEL.indexOf(nivel.nivel as (typeof CLAVES_NIVEL)[number]) : -1;
  return (
    <section className="sec" id="nivel">
      <div className="tit">
        <div><span className="mono">{numero} · Tu nivel</span><h2>Sube de nivel como en un juego</h2></div>
        <Link className="ver" href="/ranking">Ver el ranking →</Link>
      </div>
      <div className="camino glass">
        <BarraNivel nivel={nivel} tabla={tabla} femenino={femenino} />
        <div className="niveles">
          {tabla.map((n, i) => (
            <figure key={n.nivel} className={n.nivel === nivel.nivel ? "ahora" : undefined}>
              <Insignia clave={n.nivel} tam={58} apagada={i > hasta} />
              <figcaption>{nombreNivel(n, femenino)}<br />{cifra(n.puntos)}</figcaption>
            </figure>
          ))}
        </div>
      </div>
      <CreditosInsignias />
    </section>
  );
}

// El saludo del hero de Inicio con su nivel: «Hola, Ana · Maga» (antes de 300 puntos, solo «Hola, Ana»)
export async function SaludoNivel() {
  const yo = await usuarioActual();
  if (!yo) return null;
  const nombre = yo.nombre.split(" ")[0];
  if (yo.rol !== "alumno") return <span className="mono">Hola, {nombre}</span>;
  const { nivel } = await leerMisNiveles(yo);
  return <span className="mono">Hola, {nombre}{nivel?.nombre ? ` · ${nivel.nombre}` : ""}</span>;
}
