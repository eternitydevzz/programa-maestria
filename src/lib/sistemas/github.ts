// Panel → Sistemas → «Esperan acceso a GitHub» (Cristian, 1 nov): al lanzar se invita a mano. Esperan los del programa
// completo con acceso que ya dejaron su usuario y aún no están invitados. Función pura: se prueba con Vitest.
export type FilaGithub = { id: string; nombre: string; email: string; plan: string | null; estado: string; github_usuario: string | null; github_estado: string };

const CON_ACCESO = new Set(["activo", "aviso_impago", "cancela_al_final"]);

export function esperanGithub<T extends FilaGithub>(filas: T[]): T[] {
  return filas.filter((f) => f.plan === "completo" && CON_ACCESO.has(f.estado) && Boolean(f.github_usuario?.trim()) && f.github_estado === "sin_pedir");
}
