// Catálogo común (módulos y clases sin contenido protegido) y qué parte ve cada uno. Sin base de datos: se prueba
// con Vitest. La lectura con caché está en src/lib/datos/comun.ts.

export type ModuloComun = {
  id: string; slug: string; codigo: string; titulo: string; fase: number | null; portada: string | null; orden: number;
  es_bonus: boolean; enlace: string | null; estado: string; oculto: boolean; en_membresia: boolean; en_completo: boolean;
  proximamente?: boolean;   // «Próximamente» a mano (202611020003): se ve la tarjeta, pero no se abre
};
export type ClaseComun = {
  id: string; modulo_id: string; num: string; titulo: string; tipo: string; solo_completo: boolean; orden: number;
  estado: string; activo: string | null; duracion_min: number | null; grupo: string; grupo_orden: number;
};
export type Catalogo = { modulos: ModuloComun[]; clases: ClaseComun[] };

type Quien = { rol: string; plan: "membresia" | "completo" | null };

// La misma regla que las políticas RLS «ver módulos de mi plan» y «ver clases»: el equipo lo ve todo; el alumno con
// acceso, los módulos publicados, no ocultos y de su plan, y de ellos las clases publicadas. Sin acceso, nada.
export function filtrarCatalogo(cat: Catalogo, yo: Quien, conAcceso: boolean): Catalogo {
  if (yo.rol !== "alumno") return cat;
  if (!conAcceso) return { modulos: [], clases: [] };
  const modulos = cat.modulos.filter((m) => m.estado === "publicada" && !m.oculto && ((yo.plan === "membresia" && m.en_membresia) || (yo.plan === "completo" && m.en_completo)));
  const ids = new Set(modulos.map((m) => m.id));
  return { modulos, clases: cat.clases.filter((c) => c.estado === "publicada" && ids.has(c.modulo_id)) };
}
