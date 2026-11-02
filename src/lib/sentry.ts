// Lo que Sentry recoge, igual en el servidor y en el navegador. Solo errores (sin trazas: el plan gratis da 5.000 al
// mes) y nada personal: Sentry 11 recoge por defecto cookies (la sesión de Supabase), cabeceras, cuerpos, variables y
// lo que se manda a la IA. Todo eso, apagado. El id del alumno lo pone usuarioActual a mano (para contar a cuántos falla).
// Sin DSN no envía nada (local y CI).
export const opcionesSentry = {
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  // Trazas apagadas; SENTRY_TRAZAS (0–1) las enciende un rato para medir la velocidad (solo el servidor la lee)
  tracesSampleRate: Number(process.env.SENTRY_TRAZAS ?? 0) || 0,
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: false,
    httpBodies: [],
    urlQueryParams: false,
    genAI: { inputs: false, outputs: false },
    databaseQueryData: false,
    stackFrameVariables: false,
  },
};
