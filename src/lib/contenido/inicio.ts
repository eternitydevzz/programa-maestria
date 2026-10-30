// Clase destacada de Inicio (§7.3; Cristian, 30 oct): la que elige el admin («Destacar en Inicio»); si al alumno no le
// toca verla (módulo cerrado o «solo completo» en el Club), la de por defecto (M01 · Clase 01); si coincide con
// «Continuar» (alumno nuevo), otra de «Empieza por aquí» para no repetir. Sin base de datos: se prueba con Vitest.
type ConId = { id: string };

export function elegirDestacada<C extends ConId>(d: {
  elegidaId: string | null; porDefectoId: string | null; continuarId: string | null; disponibles: C[]; empieza: C[];
}): C | null {
  const busca = (id: string | null) => (id ? d.disponibles.find((c) => c.id === id) : undefined);
  const elegida = busca(d.elegidaId) ?? busca(d.porDefectoId) ?? d.empieza[0] ?? null;
  if (elegida && d.continuarId && elegida.id === d.continuarId) return d.empieza.find((c) => c.id !== d.continuarId) ?? elegida;
  return elegida;
}
