"use client";
// Un solo reproductor de vídeo para toda la plataforma (Cristian, 1 nov). Vive en el marco (Shell), que no se quita al
// navegar: en la clase se pinta encima de su hueco (`HuecoVideo`); si sales de la clase mientras suena, sigue en pequeño
// abajo a la derecha con ✕ y el enlace a su clase; si estaba en pausa, se cierra. Así nunca suenan dos vídeos ni queda
// uno sonando escondido (Next 16 esconde la página anterior con <Activity> en vez de quitarla). El iframe nunca cambia de
// sitio en el DOM (solo de estilo): moverlo lo recargaría.
import Link from "next/link";
import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { alSalirDeLaClase, leerEventoPlayerjs, mensajePlayerjs } from "@/lib/video/reproductor";

export type VideoClase = { claseId: string; titulo: string; url: string; enlace: string };
type Hueco = { claseId: string; el: HTMLElement };
type Ctx = { video: VideoClase | null; abrir: (v: VideoClase) => void; ponerHueco: (h: Hueco) => void; quitarHueco: (claseId: string) => void };

const Contexto = createContext<Ctx | null>(null);
export const useReproductor = () => useContext(Contexto);

// Pregunta al reproductor de Bunny si está en pausa (player.js «getPaused»). Sin respuesta en 800 ms: null
function preguntarPausa(f: HTMLIFrameElement | null): Promise<boolean | null> {
  const ventana = f?.contentWindow;
  if (!ventana) return Promise.resolve(null);
  const oyente = `pausa-${Date.now()}`;
  return new Promise((listo) => {
    const fin = (v: boolean | null) => { window.removeEventListener("message", oir); clearTimeout(reloj); listo(v); };
    const oir = (e: MessageEvent) => {
      if (e.source !== ventana) return;
      const m = leerEventoPlayerjs(e.data, e.origin);
      const texto = typeof e.data === "string" ? e.data : JSON.stringify(e.data);
      if (m?.evento === "getPaused" && texto.includes(oyente)) fin(m.valor === true);
    };
    const reloj = setTimeout(() => fin(null), 800);
    window.addEventListener("message", oir);
    ventana.postMessage(mensajePlayerjs("getPaused", undefined, oyente), "*");
  });
}

export function ProveedorReproductor({ children }: { children: ReactNode }) {
  const [video, setVideo] = useState<VideoClase | null>(null);
  // «decidiendo»: acaba de salir de su clase y se le pregunta a Bunny si suena (la caja sigue montada, invisible)
  const [modo, setModo] = useState<"clase" | "decidiendo" | "mini">("clase");
  const [hueco, setHueco] = useState<Hueco | null>(null);
  const iframe = useRef<HTMLIFrameElement>(null);
  const actual = useRef<VideoClase | null>(null);   // para las respuestas sin cierres viejos
  const modoActual = useRef(modo);
  const cambiarModo = useCallback((m: typeof modo) => { modoActual.current = m; setModo(m); }, []);

  const cerrar = useCallback(() => { actual.current = null; setVideo(null); }, []);
  const abrir = useCallback((v: VideoClase) => { actual.current = v; setVideo(v); cambiarModo("clase"); }, [cambiarModo]);
  const ponerHueco = useCallback((h: Hueco) => {
    setHueco(h);
    if (actual.current?.claseId === h.claseId) cambiarModo("clase");
  }, [cambiarModo]);
  const quitarHueco = useCallback((claseId: string) => {
    setHueco((h) => (h?.claseId === claseId ? null : h));
    if (actual.current?.claseId !== claseId) return;
    cambiarModo("decidiendo");
    void preguntarPausa(iframe.current).then((enPausa) => {
      // Si mientras tanto volvió a su clase o abrió otra, no se toca
      if (actual.current?.claseId !== claseId || modoActual.current !== "decidiendo") return;
      if (alSalirDeLaClase(enPausa) === "mini") cambiarModo("mini");
      else cerrar();
    });
  }, [cambiarModo, cerrar]);

  const ctx = useMemo(() => ({ video, abrir, ponerHueco, quitarHueco }), [video, abrir, ponerHueco, quitarHueco]);
  const enSuClase = Boolean(video && hueco?.claseId === video.claseId);
  const fuera = !enSuClase && (modo === "mini" || modo === "decidiendo");
  return (
    <Contexto.Provider value={ctx}>
      {children}
      {video && (fuera || enSuClase) && (
        <CajaVideo video={video} mini={fuera} oculto={fuera && modo === "decidiendo"} hueco={enSuClase ? hueco!.el : null} iframe={iframe} cerrar={cerrar} />
      )}
    </Contexto.Provider>
  );
}

// En la clase, la caja copia la posición y el tamaño de su hueco (scroll, cambio de tamaño de la ventana o del hueco)
function CajaVideo({ video, mini, oculto, hueco, iframe, cerrar }: {
  video: VideoClase; mini: boolean; oculto: boolean; hueco: HTMLElement | null; iframe: React.RefObject<HTMLIFrameElement | null>; cerrar: () => void;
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
    <div ref={caja} className={["repro", mini && "repro-mini", oculto && "repro-oculto"].filter(Boolean).join(" ")} role={mini ? "region" : undefined} aria-label={mini ? "Vídeo en reproducción" : undefined}>
      {mini && (
        <div className="repro-barra">
          <Link href={video.enlace}>{video.titulo}</Link>
          <Link href={video.enlace} className="repro-volver" aria-label="Volver a la clase" title="Volver a la clase">↗</Link>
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
