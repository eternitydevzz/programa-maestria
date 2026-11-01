"use client";
// Reproductor de Bunny (plan §5.17.3). Al abrir la clase pide a /api/video/[clase] la URL firmada (5 min) y carga el
// iframe de Bunny: el alumno solo pulsa una vez, en el ▶ del propio reproductor (Cristian, 31 oct: «que no haya que
// hacer varios clics»). La firma solo hace falta para cargar el iframe; después el reproductor firma solo cada trozo.
// VistaClase lo monta con key = id de la clase: al cambiar de clase empieza de cero.
// El iframe ya no vive aquí: lo pinta el reproductor único de la app (ReproductorGlobal) encima de este hueco, y si el
// alumno sale de la clase mientras suena, sigue en pequeño abajo a la derecha (Cristian, 1 nov).
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { HuecoVideo, useReproductor } from "@/components/video/ReproductorGlobal";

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
  const r = useReproductor();
  const enlace = usePathname();
  const yaSuena = r?.video?.claseId === claseId;   // vuelve a su clase: el mismo vídeo sigue, sin pedir otra firma
  const abrir = r?.abrir;

  useEffect(() => {
    if (yaSuena) return;
    const c = new AbortController();
    void pedirFirma(claseId, c.signal).then((e) => { if (!c.signal.aborted) setEstado(e); });
    // Al esconderse la clase (Activity) o abrirse su vídeo: sin firma vieja (dura 5 min) para la próxima vez
    return () => { c.abort(); setEstado({ tipo: "cargando" }); };
  }, [claseId, yaSuena]);

  useEffect(() => {
    if (estado.tipo === "listo" && abrir) abrir({ claseId, titulo, url: estado.url, enlace });
  }, [estado, abrir, claseId, titulo, enlace]);

  function reintentar() {
    setEstado({ tipo: "cargando" });
    void pedirFirma(claseId).then(setEstado);
  }

  return (
    <HuecoVideo claseId={claseId}>
      {portada}
      {estado.tipo === "error"
        ? <div className="pie" role="alert"><span>{estado.mensaje}</span><button type="button" className="enlace-azul" onClick={reintentar}>Reintentar</button></div>
        : !yaSuena && estado.tipo === "cargando" && pie}
    </HuecoVideo>
  );
}
