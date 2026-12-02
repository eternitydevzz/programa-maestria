"use client";
// Engranaje de una sección del menú, solo para el admin (Cristian, 2 nov): ocultarla o elegir si la ven el Club, el
// completo o los dos. Mismo estilo que el engranaje de los módulos (.editor-mod). Va en un portal a <body>: dentro del
// menú de cristal el popup quedaría encerrado.
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/Icon";
import { Modal } from "@/components/ui/Modal";
import { InterruptorDirecto } from "@/components/avisos/InterruptorDirecto";
import { guardarSeccion } from "@/lib/acciones/secciones";
import type { AjusteSeccion, Seccion } from "@/lib/secciones/secciones";

// Lo que se ve al lado del nombre en el menú del admin, solo si no es lo normal (visible para su plan de siempre)
export function etiquetaSeccion(a: AjusteSeccion): string | null {
  if (a.oculta) return "Oculta";
  if (a.club && a.completo) return null;
  if (a.club) return "Solo Club";
  if (a.completo) return null;
  return "Nadie";
}

export function EngranajeSeccion({ seccion, nombre, ajuste }: { seccion: Seccion; nombre: string; ajuste: AjusteSeccion }) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [local, setLocal] = useState<{ de: AjusteSeccion; val: Partial<AjusteSeccion> }>({ de: ajuste, val: {} });
  const [aviso, setAviso] = useState("");
  const [ocupado, empezar] = useTransition();
  const a: AjusteSeccion = { ...ajuste, ...(local.de === ajuste ? local.val : {}) };
  const guardar = (cambios: Partial<AjusteSeccion>) => {
    setLocal({ de: ajuste, val: { ...(local.de === ajuste ? local.val : {}), ...cambios } });
    empezar(async () => {
      setAviso("");
      const r = await guardarSeccion(seccion, cambios);
      if (!r.ok) { setAviso(r.error.mensaje); setLocal({ de: ajuste, val: {} }); return; }
      router.refresh();
    });
  };
  const visibles = [
    { oculta: false, titulo: "Visible", texto: "La ven los alumnos de los planes que marques" },
    { oculta: true, titulo: "Oculta", texto: "Desaparece del menú y su página no existe para los alumnos" },
  ];
  return (
    <>
      <button type="button" className="m-engranaje" aria-label={`Ajustes de ${nombre}`} onClick={(e) => { e.preventDefault(); setAviso(""); setAbierto(true); }}>
        <Icon nombre="engranaje" />
      </button>
      {abierto && createPortal(
        <Modal abierto onCerrar={() => setAbierto(false)} etiquetadoPor={`seccion-${seccion}`}>
          <div className="editor-mod">
            <span className="mono">Menú · Ajustes de la sección</span>
            <h2 id={`seccion-${seccion}`}>{nombre}</h2>

            <div className="campo">
              <span>Qué ve el alumno</span>
              <div className="opciones-ed dos" role="radiogroup" aria-label="Qué ve el alumno">
                {visibles.map((o) => (
                  <button key={o.titulo} type="button" role="radio" aria-checked={a.oculta === o.oculta} className={`opcion-ed ${o.oculta ? "oculto" : "visible"}`} disabled={ocupado}
                    onClick={() => a.oculta !== o.oculta && guardar({ oculta: o.oculta })}>
                    <i /><b>{o.titulo}</b><small>{o.texto}</small>
                  </button>
                ))}
              </div>
            </div>

            <div className="campo">
              <span>Quién la ve</span>
              <div className="opciones-ed dos">
                <button type="button" className="opcion-ed plan" aria-pressed={a.club} disabled={ocupado} onClick={() => guardar({ club: !a.club })}>
                  <i /><b>Club</b><small>{a.club ? "La ve" : a.completo ? "Le sale con candado (subir de plan)" : "No la ve"}</small>
                </button>
                <button type="button" className="opcion-ed plan" aria-pressed={a.completo} disabled={ocupado} onClick={() => guardar({ completo: !a.completo })}>
                  <i /><b>Programa completo</b><small>{a.completo ? "La ve" : "No la ve"}</small>
                </button>
              </div>
              {!a.club && !a.completo && <small className="aviso-ed">Así no la ve ningún alumno.</small>}
              <small>El equipo la ve siempre. Cambia también lo que deja la base de datos (directos, sistemas y simulador).</small>
            </div>

            {/* Popup del directo 10 min antes (mejora 8): apagado hasta que Cristian lo encienda */}
            {seccion === "calendario" && <InterruptorDirecto />}

            {aviso && <p className="login-error" role="alert">{aviso}</p>}
          </div>
        </Modal>,
        document.body,
      )}
    </>
  );
}
