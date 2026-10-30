// Barra de progreso (§4.3: degradado 90deg de --blue a --glow). «valor» de 0 a 100.
export function BarraProgreso({ valor, etiqueta }: { valor: number; etiqueta?: string }) {
  const v = Math.max(0, Math.min(100, Math.round(valor)));
  return (
    <div className="barra" role="progressbar" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100} aria-label={etiqueta}>
      <div style={{ width: `${v}%` }} />
    </div>
  );
}
