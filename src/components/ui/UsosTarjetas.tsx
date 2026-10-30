// «Para qué lo vas a usar» en tarjetas de 4 colores (.g-usos de la Biblioteca; colores de §4.1)
export type ColorUso = "azul" | "morado" | "verde" | "naranja" | "rosa";
export type Uso = { color: ColorUso; etiqueta: string; titulo: string; texto: string };

export function UsosTarjetas({ usos, id = "usos" }: { usos: Uso[]; id?: string }) {
  if (!usos.length) return null;
  return (
    <section id={id}>
      <span className="g-etq">Para qué lo vas a usar</span>
      <div className="g-usos">
        {usos.map((u) => (
          <div key={u.titulo} className={`g-uso uso-${u.color}`}>
            <span className="g-uso-etq">{u.etiqueta}</span>
            <h3>{u.titulo}</h3>
            <p>{u.texto}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
