// Premios de «Canjear puntos» (mejora 16, Cristian 30 nov). Los precios los manda la base (canjear()); aquí, los textos.
export const PREMIOS = [
  { id: "vip_1500", puntos: 1500, titulo: "1 sesión VIP con cualquier mentor" },
  { id: "pro_club_2000", puntos: 2000, titulo: "1 mes gratis de Claude Pro o de Club Maestria + 1 sesión VIP con cualquier mentor" },
  { id: "max_3000", puntos: 3000, titulo: "1 mes de Claude Max + 1 sesión VIP" },
  { id: "max_presencial_5000", puntos: 5000, titulo: "1 mes de Claude Max + 1 sesión VIP presencial" },
] as const;

export function nombrePremio(premio: string, opcion: string | null): string {
  const p = PREMIOS.find((x) => x.id === premio);
  if (!p) return premio;
  if (premio === "pro_club_2000" && opcion) return `1 mes de ${opcion === "club" ? "Club Maestria" : "Claude Pro"} + sesión VIP`;
  return p.titulo;
}
