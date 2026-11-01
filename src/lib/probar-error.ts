// Interruptor para ver la página de error (error.tsx) en academy (Cristian, 1 nov): /inicio?probar-error=1 lanza un error
// solo si quien entra es una cuenta de prueba. A un alumno real no le hace nada. Función pura: se prueba con Vitest.
export function debeProvocarError(yo: { es_prueba: boolean } | null, valor: string | undefined): boolean {
  return Boolean(yo?.es_prueba) && valor === "1";
}
