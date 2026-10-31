"use client";
// Reproductor de Bunny (plan §5.17.3). Al abrir la clase pide a /api/video/[clase] la URL firmada (5 min) y carga el
// iframe de Bunny: el alumno solo pulsa una vez, en el ▶ del propio reproductor (Cristian, 31 oct: «que no haya que
// hacer varios clics»). La firma solo hace falta para cargar el iframe; después el reproductor firma solo cada trozo.
// VistaClase lo monta con key = id de la clase: al cambiar de clase empieza de cero.
import { useEffect, useState, type ReactNode } from "react";

type Estado = { tipo: "cargando" } | { tipo: "listo"; url: string } | { tipo: "error"; mensaje: string };

async function pedirFirma(claseId: string, senal?: AbortSignal): Promise<Estado> {
  try {
    const r = await fetch(`/api/video/${claseId}`, { cache: "no-store", signal: senal });
    const d = (await r.json().catch(() => ({}))) as { url?: string; mensaje?: string };
    if (!r.ok || !d.url) return { tipo: "error", mensaje: d.mensaje ?? "No se pudo cargar el vídeo." };
    return { tipo: "listo", url: d.url };
  } catch {
    return { tipo: "error", mensaje: "No se pudo cargar el vídeo. Revisa tu conexión." };
  }
}

export function ReproductorBunny({ claseId, titulo, portada, pie }: { claseId: string; titulo: string; portada: ReactNode; pie: ReactNode }) {
  const [estado, setEstado] = useState<Estado>({ tipo: "cargando" });

  useEffect(() => {
    const c = new AbortController();
    void pedirFirma(claseId, c.signal).then((e) => { if (!c.signal.aborted) setEstado(e); });
    return () => c.abort();
  }, [claseId]);

  function reintentar() {
    setEstado({ tipo: "cargando" });
    void pedirFirma(claseId).then(setEstado);
  }

  if (estado.tipo === "listo") {
    return (
      <div className="video">
        <iframe src={estado.url} title={titulo} allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture" allowFullScreen />
      </div>
    );
  }

  return (
    <div className="video" aria-busy={estado.tipo === "cargando"}>
      {portada}
      {estado.tipo === "error"
        ? <div className="pie" role="alert"><span>{estado.mensaje}</span><button type="button" className="enlace-azul" onClick={reintentar}>Reintentar</button></div>
        : pie}
    </div>
  );
}
