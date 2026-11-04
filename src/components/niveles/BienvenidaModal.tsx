"use client";
// Los 5 pasos de la bienvenida (maquetas/bienvenida.html) dentro del Modal de la marca: «Siguiente →», «Saltar» y, en
// el último, «Empezar →». Cerrar con ✕, Esc o tocando fuera cuenta como «Saltar». Lo elegido en «¿Mago o Maga?» se
// guarda al momento (guardarTratamiento) y al terminar se marca tour_visto.
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Modal } from "@/components/ui/Modal";
import { guardarTratamiento, terminarBienvenida } from "@/lib/acciones/niveles";
import { nombreNivel, type FilaNivel } from "@/lib/niveles/niveles";
import { cifra } from "@/lib/ranking";
import { Insignia } from "./Insignia";

type Props = {
  nombre: string;
  club: boolean;
  tratamiento: "masculino" | "femenino" | null;
  tabla: FilaNivel[];
  ganar: { texto: string; puntos: number }[];
  modulos: number;
  abiertos: number;
};

const TOTAL = 5;

export function BienvenidaModal({ nombre, club, tratamiento, tabla, ganar, modulos, abiertos }: Props) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(true);
  const [paso, setPaso] = useState(1);
  const [trato, setTrato] = useState(tratamiento);
  const [aviso, setAviso] = useState("");
  const [guardando, empezar] = useTransition();

  const elegir = (t: "masculino" | "femenino") => {
    setTrato(t);
    empezar(async () => {
      const r = await guardarTratamiento(t);
      setAviso(r.ok ? "" : r.error.mensaje);
    });
  };
  const terminar = () => {
    setAbierto(false);
    empezar(async () => {
      await terminarBienvenida(trato);
      router.refresh();
    });
  };
  const fem = trato === "femenino";

  return (
    <Modal abierto={abierto} onCerrar={terminar} etiquetadoPor="niv-bv-titulo">
      <div className="niv-bv">
        <div className="niv-pasos" aria-hidden="true">
          {Array.from({ length: TOTAL }, (_, i) => <i key={i} className={i < paso ? "si" : undefined} />)}
        </div>
        <div className="niv-bv-cuerpo" id="niv-bv-titulo" aria-live="polite">
          {paso === 1 && (
            <>
              <span className="mono">1 de 5 · Classroom</span>
              <h2>Hola, {nombre}. Aquí no vas a ver 1.000 horas de vídeo: <em>vas a darle 1.000 horas de trabajo a la IA</em></h2>
              <p>Tienes {modulos} módulos. {abiertos === 1 ? "1 ya está abierto" : `${abiertos} ya están abiertos`} y los demás se abren solos, uno cada semana.</p>
              <div className="niv-ilu glass niv-lista">
                <span><b>{abiertos}</b>{abiertos === 1 ? "módulo abierto" : "módulos abiertos"} para empezar hoy</span>
                <span><b>+1</b>módulo nuevo cada semana</span>
                <span><b>✓</b>marca cada clase al terminarla y suma puntos</span>
              </div>
            </>
          )}
          {paso === 2 && (
            <>
              <span className="mono">2 de 5 · Una clase</span>
              <h2>Cada clase trae todo para <em>apalancarte en Claude</em></h2>
              <p>Resumen, checklist, diagrama, prompts, skills y archivos. Con un botón lo copias todo para pegárselo a Claude.</p>
              <div className="niv-ilu glass">
                <div className="niv-prompt">Resumen + transcripción + checklist + prompts de la clase<span>Copiar para Claude</span></div>
              </div>
            </>
          )}
          {paso === 3 && (
            <>
              <span className="mono">3 de 5 · Tu nivel</span>
              <h2>Sube de nivel como en un juego</h2>
              <p>Cada nivel te da su certificado. Antes de empezar: ¿cómo te llamamos?</p>
              <div className="niv-elige" role="group" aria-label="Mago o Maga">
                <button type="button" aria-pressed={trato === "masculino"} onClick={() => elegir("masculino")} disabled={guardando}>
                  <Insignia clave="mago" tam={52} />Mago
                </button>
                <button type="button" aria-pressed={trato === "femenino"} onClick={() => elegir("femenino")} disabled={guardando}>
                  <Insignia clave="mago" tam={52} />Maga
                </button>
              </div>
              <div className="niv-fila-ins">
                {tabla.map((n) => (
                  <figure key={n.nivel}>
                    <Insignia clave={n.nivel} tam={40} apagada />
                    {nombreNivel(n, fem)}<br />{cifra(n.puntos)}
                  </figure>
                ))}
              </div>
              <div className="niv-ganar">
                {ganar.map((g) => <span key={g.texto}>{g.texto} <b>+{g.puntos}</b></span>)}
              </div>
              <p className="niv-nota">Lo puedes cambiar cuando quieras en tu Perfil.</p>
              {aviso && <p className="niv-nota" role="alert">{aviso}</p>}
            </>
          )}
          {paso === 4 && (
            <>
              <span className="mono">4 de 5 · Maestro</span>
              <h2>Maestro responde tus dudas <em>de las clases</em></h2>
              <p>Primero busca en las respuestas guardadas, que no gastan tus usos. Si no hay, usa la IA con los usos que tienes cada día.</p>
              <div className="niv-ilu glass niv-lista">
                <span><b>?</b>«¿Qué tengo que hacer esta semana?»</span>
                <span><b>?</b>«Resúmeme M04 en 5 puntos»</span>
              </div>
            </>
          )}
          {paso === 5 && (
            <>
              <span className="mono">5 de 5 · Tu perfil</span>
              {/* La foto ya la puso antes de entrar (foto obligatoria, Cristian 4 nov) */}
              <h2>Tu perfil, <em>listo</em></h2>
              <p>En tu Perfil están tu plan, tus certificados y tus avisos por email.{club ? "" : " Pon también tu usuario de GitHub para recibir los 9 Sistemas."}</p>
            </>
          )}
        </div>
        <div className="niv-pie">
          {paso < TOTAL ? <button type="button" className="niv-saltar" onClick={terminar}>Saltar</button> : <span />}
          {paso < TOTAL ? (
            <button type="button" className="btn" onClick={() => setPaso((p) => p + 1)}>Siguiente →</button>
          ) : (
            <button type="button" className="btn" onClick={terminar}>Empezar →</button>
          )}
        </div>
      </div>
    </Modal>
  );
}
