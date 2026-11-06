// Dónde va una clase nueva (crearClase): el siguiente número y orden del módulo y, si se pide un grupo nuevo, el orden
// de ese grupo (al final). Sin base de datos, para poder probarlo (clase-nueva.test.ts).
export function planClaseNueva(clases: { num: string; orden: number }[], grupos: { orden: number }[]) {
  return {
    num: String(Math.max(0, ...clases.map((c) => Number(c.num) || 0)) + 1).padStart(2, "0"),
    orden: Math.max(0, ...clases.map((c) => c.orden)) + 1,
    ordenGrupo: Math.max(0, ...grupos.map((g) => g.orden)) + 1,
  };
}
