// Árbol del panel de contenido (§8.4): mover módulos y clases sin tocar la lista original (cada cambio
// devuelve una nueva), y sacar de ahí lo que se guarda. Sin base de datos: se prueba con Vitest.

export type ClaseArbol = { id: string; num: string; titulo: string; estado: string; estadoProduccion: string; soloCompleto: boolean; version: string; conVideo?: boolean };
export type GrupoArbol = { id: string; nombre: string; clases: ClaseArbol[] };
export type ModuloArbol = {
  id: string; slug: string; codigo: string; titulo: string; version: string; esBonus: boolean; estado?: string;
  oculto: boolean; enMembresia: boolean; enCompleto: boolean;
  dripMembresia: number; dripCompleto: number; desbloqueoFecha: string | null; proximamente?: boolean;
  grupos: GrupoArbol[];
};
// Lo que recibe guardar_estructura() en la base de datos
export type EstructuraModulo = { modulo: string; grupos: { grupo: string; clases: string[] }[] };

const limitar = (n: number, max: number) => Math.max(0, Math.min(n, max));

export function moverModulo(lista: ModuloArbol[], id: string, indice: number): ModuloArbol[] {
  const desde = lista.findIndex((m) => m.id === id);
  if (desde < 0) return lista;
  const resto = lista.filter((m) => m.id !== id);
  const hasta = limitar(indice, resto.length);
  return [...resto.slice(0, hasta), lista[desde], ...resto.slice(hasta)];
}

export function buscarClase(lista: ModuloArbol[], claseId: string) {
  for (const m of lista)
    for (const g of m.grupos) {
      const i = g.clases.findIndex((c) => c.id === claseId);
      if (i >= 0) return { modulo: m, grupo: g, indice: i, clase: g.clases[i] };
    }
  return null;
}

// indice: la posición en el grupo de destino, contada sin la clase que se mueve
export function moverClase(lista: ModuloArbol[], claseId: string, destino: { grupo: string; indice: number }): ModuloArbol[] {
  const origen = buscarClase(lista, claseId);
  const existeDestino = lista.some((m) => m.grupos.some((g) => g.id === destino.grupo));
  if (!origen || !existeDestino) return lista;
  return lista.map((m) => ({
    ...m,
    grupos: m.grupos.map((g) => {
      const sin = g.clases.filter((c) => c.id !== claseId);
      if (g.id !== destino.grupo) return sin.length === g.clases.length ? g : { ...g, clases: sin };
      const i = limitar(destino.indice, sin.length);
      return { ...g, clases: [...sin.slice(0, i), origen.clase, ...sin.slice(i)] };
    }),
  }));
}

// Botones ↑ ↓ (móvil y teclado): un puesto dentro del módulo; en el borde de un grupo pasa al de al lado
export function moverClasePaso(lista: ModuloArbol[], claseId: string, paso: -1 | 1): ModuloArbol[] {
  const o = buscarClase(lista, claseId);
  if (!o) return lista;
  const gi = o.modulo.grupos.findIndex((g) => g.id === o.grupo.id);
  const dentro = o.indice + paso;
  if (dentro >= 0 && dentro < o.grupo.clases.length) return moverClase(lista, claseId, { grupo: o.grupo.id, indice: dentro });
  const vecino = o.modulo.grupos[gi + paso];
  if (!vecino) return lista;
  return moverClase(lista, claseId, { grupo: vecino.id, indice: paso === -1 ? vecino.clases.length : 0 });
}

export function estructuraDe(lista: ModuloArbol[], modulos: string[]): EstructuraModulo[] {
  return lista
    .filter((m) => modulos.includes(m.id))
    .map((m) => ({ modulo: m.id, grupos: m.grupos.map((g) => ({ grupo: g.id, clases: g.clases.map((c) => c.id) })) }));
}

// Filtros del árbol (entrega 4, maqueta panel-contenido.html): «Todo», «Sin vídeo» y «Borradores». Con un filtro solo
// quedan los módulos con alguna clase que encaje, y de ellos solo esas clases (con filtro no se arrastra ni se mueve).
export type FiltroArbol = "todo" | "sin_video" | "borradores";
const encaja: Record<Exclude<FiltroArbol, "todo">, (c: ClaseArbol) => boolean> = {
  sin_video: (c) => c.conVideo === false,
  borradores: (c) => c.estado === "borrador",
};

export function filtrarArbol(lista: ModuloArbol[], filtro: FiltroArbol): ModuloArbol[] {
  if (filtro === "todo") return lista;
  return lista
    .map((m) => ({ ...m, grupos: m.grupos.map((g) => ({ ...g, clases: g.clases.filter(encaja[filtro]) })).filter((g) => g.clases.length) }))
    .filter((m) => m.grupos.length);
}

export function contarFiltros(lista: ModuloArbol[]): { sinVideo: number; borradores: number } {
  const clases = lista.flatMap((m) => m.grupos.flatMap((g) => g.clases));
  return { sinVideo: clases.filter(encaja.sin_video).length, borradores: clases.filter(encaja.borradores).length };
}
