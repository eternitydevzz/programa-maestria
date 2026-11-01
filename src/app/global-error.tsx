"use client";
// Error que tumba hasta el layout raíz: sustituye a todo el documento, así que no lleva las hojas de estilo de la app.
// Lleva la marca (§4) en estilos propios y sigue el tema del sistema.
import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

const CSS = `
:root { --fondo: #f4f7fc; --tinta: #071433; --suave: #5b6b86; --caja: rgba(255,255,255,.75); --linea: rgba(7,20,51,.1); }
@media (prefers-color-scheme: dark) { :root { --fondo: #030a22; --tinta: #eef4ff; --suave: #9fb0cc; --caja: rgba(255,255,255,.06); --linea: rgba(140,198,255,.18); } }
* { box-sizing: border-box; margin: 0; }
body { min-height: 100vh; display: grid; place-items: center; padding: 16px; background: var(--fondo); color: var(--tinta);
  font: 16px/1.5 ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; }
.caja { max-width: 460px; width: 100%; padding: 32px 26px; border-radius: 24px; background: var(--caja); border: 1px solid var(--linea); text-align: center; display: grid; gap: 12px; }
.mono { font: 600 11px ui-monospace, Menlo, monospace; letter-spacing: .12em; text-transform: uppercase; color: #4da3ff; }
h1 { font-size: 24px; letter-spacing: -.02em; line-height: 1.2; }
p { color: var(--suave); font-size: 15px; }
.botones { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; margin-top: 6px; }
button, a { display: inline-flex; align-items: center; padding: 11px 18px; border-radius: 999px; font-family: inherit; font-size: 14px; font-weight: 700; cursor: pointer; text-decoration: none; }
button { border: 0; background: #0070f8; color: #fff; box-shadow: 0 0 24px rgba(0,112,248,.45); }
a { border: 1px solid var(--linea); color: var(--tinta); background: transparent; font-weight: 600; }
`;

export default function ErrorGlobal({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
    // Los del servidor llegan con «digest» y ya los avisa onRequestError (instrumentation.ts): aquí solo los del navegador
    if (!(error instanceof Error && "digest" in error)) Sentry.captureException(error);
  }, [error]);
  return (
    <html lang="es">
      <body>
        <title>Algo ha fallado · Código Maestria</title>
        <style>{CSS}</style>
        <main className="caja" role="alert">
          <span className="mono">Código Maestria</span>
          <h1>Algo ha fallado</h1>
          <p>No hemos podido abrir la plataforma. Pulsa «Reintentar»; si sigue igual, vuelve en unos minutos.</p>
          <div className="botones">
            <button type="button" onClick={() => retry()}>Reintentar</button>
            <a href="/inicio">Ir a Inicio</a>
          </div>
        </main>
      </body>
    </html>
  );
}
