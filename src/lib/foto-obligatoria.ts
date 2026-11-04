// Foto obligatoria al entrar (Cristian, 4 nov): todos (alumnos y equipo, también el admin) ponen su foto antes de usar
// la plataforma; quien ya entró sin foto la pone la próxima vez que entre. Solo cuenta la de su propia carpeta del bucket
// (foto_url lo puede escribir el alumno: una ruta ajena no vale). Sin dependencias: se prueba con Vitest.
export const tieneFoto = (yo: { id: string; foto_url: string | null }): boolean => Boolean(yo.foto_url?.startsWith(`${yo.id}/`));
