// Panel → IA (plan §8.6c, maqueta panel-gestion.html?tab=ia): rejilla de 4 cifras (estado de la IA, gasto de 7 y 30 días y
// Maestro sin IA) y tablas por herramienta, por alumno, por modelo y por mes. Solo el admin. El interruptor «Capa IA» de la
// maqueta es aquí el estado (conectada / sin clave): apagarla de verdad tocaría Maestro y Generar (de A).
type Fila = { llamadas: number; gasto: number };
export type DatosIA = {
  gasto_7: number; gasto_30: number; gasto_mes: number; llamadas_30: number; maestro_total: number; maestro_sin_ia: number;
  por_herramienta: (Fila & { herramienta: string; tokens: number })[];
  por_modelo: (Fila & { modelo: string })[];
  por_alumno: (Fila & { nombre: string })[];
  por_mes: (Fila & { mes: string })[];
};

const HERRAMIENTA: Record<string, string> = {
  maestro: "Maestro", generar: "Generar con IA", prerevision: "Pre-revisión",
  simulador_personaje: "Simulador · personaje", simulador_ayuda: "Simulador · ayuda", simulador_evaluacion: "Simulador · evaluación",
};
const MODELO: Record<string, string> = { "claude-sonnet-5-5": "Sonnet 5.5", "claude-opus-5-5": "Opus 5.5", simulador: "Simulador (sin coste)" };
const usd = (n: number) => `$${Number(n).toFixed(2).replace(".", ",")}`;
const mes = (m: string) => { const [a, b] = m.split("-").map(Number); const t = new Date(Date.UTC(a, b - 1, 15)).toLocaleDateString("es-ES", { month: "long", year: "numeric", timeZone: "UTC" }); return t.charAt(0).toUpperCase() + t.slice(1); };

function Tabla({ cab, filas, vacio }: { cab: string[]; filas: (string | number)[][]; vacio: string }) {
  return filas.length ? (
    <div className="envoltura-tabla glass">
      <table className="tabla">
        <thead><tr>{cab.map((c, i) => <th key={c} className={i ? "num" : undefined}>{c}</th>)}</tr></thead>
        <tbody>{filas.map((f, i) => <tr key={i}>{f.map((c, j) => <td key={j} className={j ? "num" : undefined}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  ) : <p className="panel-vacio glass-vacio">{vacio}</p>;
}

export function PanelIA({ d, conectada }: { d: DatosIA; conectada: boolean }) {
  const sinIa = d.maestro_total ? `${Math.round((100 * d.maestro_sin_ia) / d.maestro_total)} %` : "—";
  return (
    <>
      <section className="rejilla negocio">
        <div className="cifra glass"><span className="mono">Capa IA</span><b>{conectada ? "Conectada" : "Sin clave"}</b><small>{conectada ? "Claude responde en Maestro, Generar, Simulador y pre-revisión" : "Sin ANTHROPIC_API_KEY: se conecta en la Fase C"}</small></div>
        <div className="cifra glass"><span className="mono">Gasto 7 días</span><b>{usd(d.gasto_7)}</b><small>{usd(d.gasto_mes)} en lo que va de mes</small></div>
        <div className="cifra glass"><span className="mono">Gasto 30 días</span><b>{usd(d.gasto_30)}</b><small>{d.llamadas_30} llamadas a la IA</small></div>
        <div className="cifra glass"><span className="mono">Maestro sin IA</span><b>{sinIa}</b><small>objetivo: 90 % · {d.maestro_total} preguntas en 30 días</small></div>
      </section>
      <div className="dos-col">
        <div className="columna">
          <span className="mono tenue">Por herramienta · 30 días</span>
          <Tabla cab={["Herramienta", "Llamadas", "Gasto"]} filas={d.por_herramienta.map((x) => [HERRAMIENTA[x.herramienta] ?? x.herramienta, x.llamadas, usd(x.gasto)])} vacio="Todavía no hay llamadas a la IA." />
          <span className="mono tenue">Por modelo · 30 días</span>
          <Tabla cab={["Modelo", "Llamadas", "Gasto"]} filas={d.por_modelo.map((x) => [MODELO[x.modelo] ?? x.modelo, x.llamadas, usd(x.gasto)])} vacio="Todavía no hay llamadas a la IA." />
        </div>
        <div className="columna">
          <span className="mono tenue">Por alumno · 30 días (los 20 que más gastan)</span>
          <Tabla cab={["Alumno", "Llamadas", "Gasto"]} filas={d.por_alumno.map((x) => [x.nombre, x.llamadas, usd(x.gasto)])} vacio="Ningún alumno ha usado la IA todavía." />
          <span className="mono tenue">Por mes</span>
          <Tabla cab={["Mes", "Llamadas", "Gasto"]} filas={d.por_mes.map((x) => [mes(x.mes), x.llamadas, usd(x.gasto)])} vacio="Sin gasto en los últimos 6 meses." />
        </div>
      </div>
    </>
  );
}
