// Qué ve el alumno cuando Supabase no guarda su contraseña nueva (crear clave y Perfil). Con la protección de contraseñas
// filtradas activada (HaveIBeenPwned, 1 nov), Auth responde «weak_password». Función pura: se prueba con Vitest.
export function mensajeErrorClave(e: { code?: string; message: string }): string {
  if (e.code === "weak_password") return "Esa contraseña es demasiado fácil o ha salido en alguna filtración de datos. Elige otra distinta.";
  if (e.code === "same_password" || e.message.includes("different")) return "Usa una contraseña distinta de la anterior.";
  return "No hemos podido guardar la contraseña. Inténtalo de nuevo.";
}
