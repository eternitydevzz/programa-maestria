// Secciones del menú con engranaje (Cristian, 2 nov): el admin oculta cada una o elige si la ven el Club, el completo o
// los dos. Se guarda en ajustes.secciones; lo que falta toma el valor de siempre. La misma regla está en la base de datos
// (seccion_abierta, migración 202611020004), que es la que protege directos, sistemas y simulador.
export const SECCIONES = ["classroom", "comunidad", "ranking", "calendario", "sistemas", "notas", "biblioteca", "maestro", "simulador"] as const;
export type Seccion = (typeof SECCIONES)[number];
export type AjusteSeccion = { oculta: boolean; club: boolean; completo: boolean };
export type AjustesSecciones = Record<Seccion, AjusteSeccion>;

// De siempre: todo para los dos planes, salvo Calendario (directos), Sistemas y Simulador, que el Club no tiene
const SOLO_COMPLETO: readonly Seccion[] = ["calendario", "sistemas", "simulador"];
export const porDefecto = (s: Seccion): AjusteSeccion => ({ oculta: false, club: !SOLO_COMPLETO.includes(s), completo: true });

export function leerAjustes(valor: unknown): AjustesSecciones {
  const guardado = (valor && typeof valor === "object" ? valor : {}) as Partial<Record<Seccion, Partial<AjusteSeccion>>>;
  return Object.fromEntries(SECCIONES.map((s) => {
    const g = guardado[s] ?? {};
    const d = porDefecto(s);
    const bool = (v: unknown, def: boolean) => (typeof v === "boolean" ? v : def);
    return [s, { oculta: bool(g.oculta, d.oculta), club: bool(g.club, d.club), completo: bool(g.completo, d.completo) }];
  })) as AjustesSecciones;
}

// Qué le pasa a esta persona con la sección: la ve, no existe para ella (oculta o no es de su plan y no puede
// subir) o le sale el candado de subir al completo (Club y la sección es del completo)
export type Acceso = "ve" | "no_existe" | "candado";
export function accesoA(a: AjusteSeccion, plan: "membresia" | "completo" | null, equipo: boolean): Acceso {
  if (equipo) return "ve";
  if (a.oculta) return "no_existe";
  if (plan === "membresia") return a.club ? "ve" : a.completo ? "candado" : "no_existe";
  if (plan === "completo") return a.completo ? "ve" : "no_existe";
  return "no_existe";
}
