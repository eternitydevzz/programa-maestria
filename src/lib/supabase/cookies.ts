// Opciones de las cookies de sesión de Supabase. Por defecto @supabase/ssr las escribe sin HttpOnly
// (comprobado en node_modules/@supabase/ssr/dist/module/utils/constants.js): aquí se fuerzan HttpOnly,
// porque no hay cliente de Supabase en el navegador (plan técnico §5).
export const opcionesCookie = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};
