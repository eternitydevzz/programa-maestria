"use client";
// Error de una página de la plataforma (§7: «error» = aviso con reintentar). El menú y la cabecera siguen (el layout no
// se cae). «Reintentar» usa retry(): vuelve a pedir los datos al servidor (Next 16; reset() solo repinta sin pedirlos).
import Link from "next/link";
import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";
import { Icon } from "@/components/Icon";

export default function ErrorPlataforma({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
    // Los del servidor llegan con «digest» y ya los avisa onRequestError (instrumentation.ts): aquí solo los del navegador
    if (!(error instanceof Error && "digest" in error)) Sentry.captureException(error);
  }, [error]);
  const digest = error instanceof Error && "digest" in error ? String((error as Error & { digest?: string }).digest ?? "") : "";
  return (
    <section className="aviso-error glass" role="alert">
      <i><Icon nombre="aviso" /></i>
      <span className="mono">Algo ha fallado</span>
      <h2>No hemos podido cargar esta página</h2>
      <p>Puede ser un corte momentáneo. Pulsa «Reintentar»; si sigue igual, escríbenos y dinos qué estabas haciendo.</p>
      <div className="acciones">
        <button type="button" className="btn" onClick={() => retry()}>Reintentar</button>
        <Link className="btn-sec" href="/inicio">Ir a Inicio</Link>
      </div>
      {digest && <small>Código del error: {digest}</small>}
    </section>
  );
}
