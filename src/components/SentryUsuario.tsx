"use client";
// Los errores del navegador llevan el id del alumno en Sentry, como los del servidor (dal.ts): así se sabe a cuántos
// alumnos les falla algo. Solo el id, sin email ni nombre.
import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

export function SentryUsuario({ id }: { id: string }) {
  useEffect(() => {
    Sentry.setUser({ id });
  }, [id]);
  return null;
}
