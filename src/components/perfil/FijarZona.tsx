"use client";
// Zona horaria del alumno (L3.2, Cristian 31 oct: «que se guarde en su navegador»): al entrar, si la del navegador no es la
// guardada, se guarda. Sin pantalla. Si no se puede (zona rara o pausado), sigue con la que tenía (Nueva York por defecto).
import { useEffect } from "react";
import { guardarZona } from "@/lib/acciones/perfil-datos";

export function FijarZona({ actual }: { actual: string }) {
  useEffect(() => {
    let zona = "";
    try {
      zona = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
    } catch {
      return;
    }
    if (zona && zona !== actual) void guardarZona(zona).catch(() => undefined);
  }, [actual]);
  return null;
}
