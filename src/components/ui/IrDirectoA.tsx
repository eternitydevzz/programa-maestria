// «Ir directo a» (§7.5): botones en escritorio y lista numerada en móvil (clase.css). Solo los bloques que existen.
export type Atajo = { id: string; etq: string };

export function IrDirectoA({ atajos }: { atajos: Atajo[] }) {
  if (!atajos.length) return null;
  return (
    <nav className="ir" aria-label="Ir directo a">
      {atajos.map((a) => (
        <a key={a.id} href={`#${a.id}`}>
          {a.etq}
        </a>
      ))}
    </nav>
  );
}
