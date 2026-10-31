"use client";
// Reproductor de Bunny (plan §5.17.3). Hasta que el alumno pulsa ▶ solo se ve la portada; al pulsar, pide a
// /api/video/[clase] la URL firmada (5 min) y carga el iframe con autoplay. Así no se firma nada que nadie vea.
import { useState, type ReactNode } from "react";
import { Icon } from "@/components/Icon";

type Estado = { tipo: "portada" } | { tipo: "cargando" } | { tipo: "listo"; url: string } | { tipo: "error"; mensaje: string };

export function ReproductorBunny({ claseId, titulo, portada, pie }: { claseId: string; titulo: string; portada: ReactNode; pie: ReactNode }) {
  const [estado, setEstado] = useState<Estado>({ tipo: "portada" });

  async function cargar() {
    setEstado({ tipo: "cargando" });
    try {
      const r = await fetch(`/api/video/${claseId}`, { cache: "no-store" });
      const d = (await r.json().catch(() => ({}))) as { ok?: boolean; url?: string; mensaje?: string };
      if (!r.ok || !d.url) throw new Error(d.mensaje ?? "No se pudo cargar el vídeo.");
      const url = new URL(d.url);
      url.searchParams.set("autoplay", "true");
      setEstado({ tipo: "listo", url: url.toString() });
    } catch (e) {
      setEstado({ tipo: "error", mensaje: e instanceof Error ? e.message : "No se pudo cargar el vídeo." });
    }
  }

  if (estado.tipo === "listo") {
    return (
      <div className="video">
        <iframe src={estado.url} title={titulo} loading="lazy" allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture" allowFullScreen />
      </div>
    );
  }

  return (
    <div className="video">
      {portada}
      <button type="button" className="play" onClick={cargar} disabled={estado.tipo === "cargando"} aria-label={`Ver el vídeo: ${titulo}`}>
        <Icon nombre="play" />
      </button>
      {estado.tipo === "error" ? <div className="pie" role="alert"><span>{estado.mensaje}</span><button type="button" className="enlace-azul" onClick={cargar}>Reintentar</button></div> : pie}
    </div>
  );
}
