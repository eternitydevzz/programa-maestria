// Mis notas (§7.11): agrupar por módulo (en el orden del Classroom) y el trozo que se enseña en cada tarjeta.
// Sin base de datos: se prueba con Vitest.
type ConModulo = { modulo: { codigo: string; titulo: string; orden: number } };

export function agruparPorModulo<N extends ConModulo>(notas: N[]): { modulo: N["modulo"]; notas: N[] }[] {
  const grupos = new Map<string, { modulo: N["modulo"]; notas: N[] }>();
  for (const n of notas) {
    const g = grupos.get(n.modulo.codigo);
    if (g) g.notas.push(n);
    else grupos.set(n.modulo.codigo, { modulo: n.modulo, notas: [n] });
  }
  return [...grupos.values()].sort((a, b) => a.modulo.orden - b.modulo.orden);
}

// Las primeras ~220 letras, sin cortar una palabra
export function trozo(texto: string, max = 220): string {
  const limpio = texto.replace(/\s+/g, " ").trim();
  if (limpio.length <= max) return limpio;
  const corte = limpio.slice(0, max);
  return `${corte.slice(0, corte.lastIndexOf(" ") > max * 0.6 ? corte.lastIndexOf(" ") : max)}…`;
}
