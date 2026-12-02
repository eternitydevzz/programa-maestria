"use client";
// Carreras (mejora 17, 1 dic; Frontend/maquetas/carreras-a.html, «Pista arcade», elegida por Cristian): elegir nivel en el
// cristal claro de la app; el juego en una pista azul noche con la barrita de tiempo; GAME OVER arcade con explosión y
// temblor (con «reducir movimiento», solo la pantalla: carreras.css). La barrita es solo visual: el tiempo lo mide el
// servidor, que también guarda la correcta y suma los puntos.
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { empezarCarrera, responderCarrera } from "@/lib/acciones/carreras";
import { botonNivel, cuenta, ESPERA_MS, fechaCorta, NOMBRE_MODO, type EstadoCarreras, type Modo, type Nivel, type Pregunta } from "@/lib/carreras/juego";

type Jugando = { partida: string; pregunta: Pregunta; modo: Modo; nivel: Nivel; recibida: number };
type Vista =
  | { tipo: "elegir" }
  | { tipo: "jugando"; j: Jugando }
  | { tipo: "gameover"; motivo: "tiempo" | "fallo"; n: number; total: number; hasta: number }
  | { tipo: "superada"; puntos: number; modo: Modo; nivel: Nivel };

const LETRAS = ["A", "B", "C", "D"];
// Hora del navegador en los manejadores (fuera del componente: el compilador de React no deja Date.now() dentro)
const marca = () => Date.now();
// Chispas siempre en el mismo sitio (sin Math.random: igual en servidor y navegador)
const CHISPAS = Array.from({ length: 36 }, (_, i) => {
  const a = (i / 36) * Math.PI * 2, r = 120 + ((i * 37) % 160);
  return { "--x": `${Math.round(Math.cos(a) * r)}px`, "--y": `${Math.round(Math.sin(a) * r)}px` } as React.CSSProperties;
});

export function Carreras({ estado }: { estado: EstadoCarreras }) {
  const [vista, setVista] = useState<Vista>({ tipo: "elegir" });
  const [aviso, setAviso] = useState("");
  const [ahora, setAhora] = useState(marca);
  const enviando = useRef(false);
  const router = useRouter();

  // Reloj de la pantalla: cuentas atrás y barrita
  useEffect(() => { const t = setInterval(() => setAhora(marca()), 200); return () => clearInterval(t); }, []);

  const empezar = async (n: Nivel) => {
    if (enviando.current) return;
    enviando.current = true; setAviso("");
    const r = await empezarCarrera(n.modo, n.nivel);
    enviando.current = false;
    if (!r.ok) { setAviso(r.error.mensaje); router.refresh(); return; }
    setVista({ tipo: "jugando", j: { partida: r.datos.partida, pregunta: r.datos.pregunta, modo: n.modo, nivel: n, recibida: marca() } });
  };

  const responder = async (j: Jugando, opcion: number) => {
    if (enviando.current) return;
    enviando.current = true;
    const r = await responderCarrera(j.partida, opcion);
    enviando.current = false;
    if (!r.ok) { setAviso(r.error.mensaje); setVista({ tipo: "elegir" }); router.refresh(); return; }
    const d = r.datos;
    if (d.resultado === "siguiente") setVista({ tipo: "jugando", j: { ...j, pregunta: d.pregunta, recibida: marca() } });
    else if (d.resultado === "superada") { setVista({ tipo: "superada", puntos: d.puntos, modo: j.modo, nivel: j.nivel }); router.refresh(); }
    else {
      // Se acabó el tiempo en el navegador (opción −1): el servidor lo da por fallo si llega dentro del margen
      setVista({ tipo: "gameover", motivo: opcion === -1 ? "tiempo" : d.motivo, n: d.n, total: j.pregunta.total, hasta: marca() + ESPERA_MS });
      router.refresh();
    }
  };

  // Sin respuesta a tiempo: se manda sola cuando se acaba su tiempo
  const jugando = vista.tipo === "jugando" ? vista.j : null;
  const restante = jugando ? jugando.pregunta.segundos * 1000 - (ahora - jugando.recibida) : 0;
  const seAcabo = useEffectEvent((j: Jugando) => { void responder(j, -1); });
  useEffect(() => {
    if (!jugando) return;
    const id = setTimeout(() => seAcabo(jugando), Math.max(0, jugando.pregunta.segundos * 1000 - (marca() - jugando.recibida)));
    return () => clearTimeout(id);
  }, [jugando]);

  const t = estado.temporada;
  const cabecera = (
    <div className="cr-cab">
      <div><small>Test express · ganas puntos</small><h1>Carreras</h1></div>
      {t && <span className="cr-temp">Temporada {t.numero} · <b>del {fechaCorta(t.empieza)} al {fechaCorta(t.termina)}</b></span>}
    </div>
  );

  if (vista.tipo === "jugando") {
    const { pregunta: p, modo, nivel } = vista.j;
    return (
      <main className="cr">
        {cabecera}
        <section className="cr-pista" aria-labelledby="cr-preg">
          <div className="cr-pista-cab"><span>{NOMBRE_MODO[modo]} · Nivel {nivel.nivel}</span><em>+{nivel.puntos} en juego</em><span>{p.n} / {p.total}</span></div>
          <div className="cr-tiempo" role="progressbar" aria-label="Tiempo" aria-valuemin={0} aria-valuemax={p.segundos} aria-valuenow={Math.max(0, Math.ceil(restante / 1000))}>
            <i key={`${p.n}`} style={{ animationDuration: `${p.segundos}s` }} />
          </div>
          <span className="cr-seg">{Math.max(0, Math.ceil(restante / 1000))}</span>
          <p className="cr-preg" id="cr-preg">{p.p}</p>
          <div className="cr-ops">
            {p.o.map((o, i) => (
              <button key={`${p.n}-${i}`} type="button" onClick={() => void responder(vista.j, i)}><b>{LETRAS[i]}</b>{o}</button>
            ))}
          </div>
        </section>
      </main>
    );
  }

  if (vista.tipo === "gameover") {
    const espera = vista.hasta - ahora;
    return (
      <main className="cr">
        {cabecera}
        <section className="cr-pista cr-go" aria-labelledby="cr-go">
          <div className="cr-boom" aria-hidden="true">{CHISPAS.map((s, i) => <i key={i} style={s} />)}</div>
          <h2 id="cr-go">GAME OVER</h2>
          <p>{vista.motivo === "tiempo" ? "Se acabó el tiempo" : "Respuesta incorrecta"} en la pregunta <b>{vista.n} de {vista.total}</b>. No gasta ninguna de tus 3 superadas de esta temporada.</p>
          {espera > 0 && <span className="cr-espera">Vuelve en {cuenta(espera)}</span>}
          <div className="cr-btns"><button type="button" onClick={() => setVista({ tipo: "elegir" })}>Elegir otro nivel</button></div>
        </section>
      </main>
    );
  }

  if (vista.tipo === "superada") {
    return (
      <main className="cr">
        {cabecera}
        <section className="cr-pista cr-ok" aria-labelledby="cr-ok">
          <h2 id="cr-ok">¡Nivel superado!</h2>
          <span className="cr-mas">+{vista.puntos} puntos</span>
          <p>{NOMBRE_MODO[vista.modo]} · Nivel {vista.nivel.nivel}. Llevas <b>{vista.nivel.superadas + 1} de 3</b> esta temporada.</p>
          <div className="cr-btns"><button type="button" className="p" onClick={() => setVista({ tipo: "elegir" })}>Elegir otro nivel</button></div>
        </section>
      </main>
    );
  }

  return (
    <main className="cr">
      {cabecera}
      {!t && <p className="cr-aviso">Ahora mismo no hay ninguna temporada abierta. Vuelve pronto.</p>}
      {aviso && <p className="cr-aviso" role="alert">{aviso}</p>}
      {t && estado.semana_completada && <p className="cr-aviso">Ya completaste tu carrera de esta semana. Vuelve el lunes (hora de Nueva York): 1 carrera completada por semana.</p>}
      {t && !estado.semana_completada && estado.hoy_quedan !== undefined && <p className="cr-aviso">{estado.hoy_quedan ? `Te ${estado.hoy_quedan === 1 ? "queda 1 partida" : `quedan ${estado.hoy_quedan} partidas`} hoy (máximo 3 al día y 1 carrera completada por semana). Si pierdes, esperas 3 minutos para jugar cualquier nivel.` : "Ya jugaste tus 3 partidas de hoy. Vuelve mañana."}</p>}
      <section className="cr-modos">
        {(["superviviente", "hardcore"] as const).map((m) => (
          <article key={m} className={`cr-modo${m === "hardcore" ? " hard" : ""}`}>
            <h2>{NOMBRE_MODO[m]} <span>{m === "hardcore" ? 8 : 10} s por pregunta</span></h2>
            <p>{m === "hardcore" ? "Preguntas más complejas. Mismas reglas, más puntos." : "Preguntas fáciles. Un fallo o se acaba el tiempo: GAME OVER."}</p>
            <div className="cr-niveles">
              {estado.niveles.filter((n) => n.modo === m).map((n) => {
                const b = botonNivel(n, ahora, estado.hoy_quedan, estado.semana_completada);
                return (
                  <div key={n.nivel} className="cr-nivel">
                    <span className="cr-num" aria-hidden="true">{n.nivel}</span>
                    <span className="cr-dat">
                      <b>Nivel {n.nivel} · {n.total} preguntas · +{n.puntos} puntos</b>
                      <span>{b.detalle}</span>
                      <span className="cr-puntos" aria-hidden="true">{[0, 1, 2].map((i) => <i key={i} className={i < n.superadas ? "si" : undefined} />)}</span>
                    </span>
                    <button type="button" className="cr-ir" disabled={!t || !b.puede} onClick={() => void empezar(n)}>{b.texto}</button>
                  </div>
                );
              })}
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
