"use client";
// Un solo reproductor de vídeo para toda la plataforma (Cristian, 1 nov). Vive en el marco (Shell), que no se quita al
// navegar: en la clase se pinta encima de su hueco (`HuecoVideo`); si sales de la clase mientras suena, sigue en pequeño
// abajo a la derecha con ✕ y el enlace a su clase; si estaba en pausa, se cierra. Así nunca suenan dos vídeos ni queda
// uno sonando escondido (Next 16 esconde la página anterior con <Activity> en vez de quitarla). El iframe nunca cambia de
// sitio en el DOM (solo de estilo): moverlo lo recargaría.
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { dondeSeVe, leerEventoPlayerjs, mensajePlayerjs } from "@/lib/video/reproductor";

export type VideoClase = { claseId: string; titulo: string; url: string; enlace: string };
type Hueco = { claseId: string; el: HTMLElement };
type Ctx = { video: VideoClase | null; abrir: (v: VideoClase) => void; ponerHueco: (h: Hueco) => void; quitarHueco: (claseId: string) => void };

const Contexto = createContext<Ctx | null>(null);
export const useReproductor = () => useContext(Contexto);

export function ProveedorReproductor({ children }: { children: ReactNode }) {
  const [video, setVideo] = useState<VideoClase | null>(null);
  const [modo, setModo] = useState<"clase" | "mini">("clase");
  const [hueco, setHueco] = useState<Hueco | null>(null);
  const iframe = useRef<HTMLIFrameElement>(null);
  const actual = useRef<VideoClase | null>(null);   // para los avisos sin cierres viejos
  const sonando = useRef(false);

  const cerrar = useCallback(() => { actual.current = null; sonando.current = false; setVideo(null); }, []);
  const abrir = useCallback((v: VideoClase) => { actual.current = v; sonando.current = false; setVideo(v); setModo("clase"); }, []);
  const ponerHueco = useCallback((h: Hueco) => {
    setHueco(h);
    if (actual.current?.claseId === h.claseId) setModo("clase");
  }, []);
  const quitarHueco = useCallback((claseId: string) => {
    setHueco((h) => (h?.claseId === claseId ? null : h));
    if (actual.current?.claseId !== claseId) return;
    if (dondeSeVe({ hayVideo: true, enSuClase: false, sonando: sonando.current }) === "mini") setModo("mini");
    else cerrar();
  }, [cerrar]);

  // Avisos del reproductor de Bunny (player.js): solo de nuestro iframe
  useEffect(() => {
    const oir = (e: MessageEvent) => {
      if (e.source !== iframe.current?.contentWindow) return;
      const m = leerEventoPlayerjs(e.data, e.origin);
      if (!m) return;
      if (m.evento === "ready") {
        for (const ev of ["play", "pause", "ended"]) iframe.current?.contentWindow?.postMessage(mensajePlayerjs("addEventListener", ev, "cm"), e.origin);
      } else if (m.evento === "play") sonando.current = true;
      else if (m.evento === "pause" || m.evento === "ended") sonando.current = false;
    };
    window.addEventListener("message", oir);
    return () => window.removeEventListener("message", oir);
  }, []);

  const ctx = useMemo(() => ({ video, abrir, ponerHueco, quitarHueco }), [video, abrir, ponerHueco, quitarHueco]);
  const enSuClase = Boolean(video && hueco?.claseId === video.claseId);
  return (
    <Contexto.Provider value={ctx}>
      {children}
      {video && (modo === "mini" || enSuClase) && (
        <CajaVideo video={video} mini={modo === "mini" && !enSuClase} hueco={enSuClase ? hueco!.el : null} iframe={iframe} cerrar={cerrar} />
      )}
    </Contexto.Provider>
  );
}

// En la clase, la caja copia la posición y el tamaño de su hueco (scroll, cambio de tamaño de la ventana o del hueco)
function CajaVideo({ video, mini, hueco, iframe, cerrar }: {
  video: VideoClase; mini: boolean; hueco: HTMLElement | null; iframe: React.RefObject<HTMLIFrameElement | null>; cerrar: () => void;
}) {
  const caja = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const c = caja.current;
    if (!c) return;
    if (!hueco) { c.style.cssText = ""; return; }
    const colocar = () => {
      const r = hueco.getBoundingClientRect();
      c.style.cssText = `top:${r.top}px;left:${r.left}px;width:${r.width}px;height:${r.height}px`;
    };
    colocar();
    const ro = new ResizeObserver(colocar);
    ro.observe(hueco);
    window.addEventListener("scroll", colocar, { capture: true, passive: true });
    window.addEventListener("resize", colocar);
    return () => { ro.disconnect(); window.removeEventListener("scroll", colocar, { capture: true }); window.removeEventListener("resize", colocar); };
  }, [hueco]);
  return (
    <div ref={caja} className={mini ? "repro repro-mini" : "repro"} role={mini ? "region" : undefined} aria-label={mini ? "Vídeo en reproducción" : undefined}>
      {mini && (
        <div className="repro-barra">
          <Link href={video.enlace}>{video.titulo}</Link>
          <button type="button" aria-label="Cerrar el vídeo" onClick={cerrar}>✕</button>
        </div>
      )}
      <iframe ref={iframe} src={video.url} title={video.titulo} allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture" allowFullScreen />
    </div>
  );
}

// El sitio del vídeo dentro de la clase: avisa al reproductor cuando se ve y cuando se esconde (al navegar)
export function HuecoVideo({ claseId, children }: { claseId: string; children: ReactNode }) {
  const r = useReproductor();
  const el = useRef<HTMLDivElement>(null);
  const poner = r?.ponerHueco, quitar = r?.quitarHueco;
  useLayoutEffect(() => {
    if (!el.current || !poner || !quitar) return;
    poner({ claseId, el: el.current });
    return () => quitar(claseId);
  }, [claseId, poner, quitar]);
  return <div className="video" ref={el}>{children}</div>;
}
