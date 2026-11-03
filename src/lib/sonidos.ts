// Sonidos del test y de subir de nivel (Cristian, 2 y 3 nov): los mismos que el cuestionario de biblioteca.codigomaestria.com
// (index.html, «Sonidos sintetizados»): tonos con Web Audio, sin archivos. Solo en el navegador; si no hay audio, nada.
// El de suspender no existe en la Biblioteca: dos tonos que bajan, con el mismo estilo.
const CLAVE = "cm-sonido";   // «off» = silenciado (como soundKey de la Biblioteca)
const DESBLOQUEO = ["touchend", "pointerup", "click", "keydown"] as const;

let ctx: AudioContext | null = null;
let preparado = false;

const silenciado = (): boolean => {
  try { return localStorage.getItem(CLAVE) === "off"; } catch { return false; }
};

function audio(): AudioContext | null {
  if (ctx) return ctx;
  if (typeof window === "undefined") return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try { ctx = new Ctor(); } catch { ctx = null; }
  return ctx;
}

// En móvil el audio solo se abre dentro de un gesto; iOS además pide reproducir algo (aunque sea mudo) en ese gesto
function desbloquear() {
  const a = audio();
  if (!a) return;
  try {
    const src = a.createBufferSource();
    src.buffer = a.createBuffer(1, 1, 22050);
    src.connect(a.destination);
    src.start(0);
  } catch { /* sin audio: todo sigue igual */ }
  const listo = () => { if (a.state === "running") DESBLOQUEO.forEach((n) => document.removeEventListener(n, desbloquear, true)); };
  if (a.state === "suspended") a.resume().then(listo).catch(() => {});
  else listo();
}

// Se llama al montar el componente que suena: escucha el primer gesto para abrir el audio
export function prepararSonidos() {
  if (preparado || typeof document === "undefined") return;
  preparado = true;
  DESBLOQUEO.forEach((n) => document.addEventListener(n, desbloquear, true));
}

function tono(freq: number, dur: number, tipo: OscillatorType = "sine", vol = 0.12, retraso = 0) {
  if (typeof window === "undefined" || silenciado()) return;
  const a = audio();
  if (!a || a.state !== "running") return;
  try {
    const t = a.currentTime + retraso;
    const osc = a.createOscillator();
    const gain = a.createGain();
    osc.type = tipo;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(a.destination);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  } catch { /* un fallo de audio nunca bloquea el test */ }
}

export const sonido = {
  clic: () => tono(700, 0.06, "sine", 0.1),
  elegir: () => { tono(540, 0.07, "triangle", 0.14); tono(900, 0.07, "sine", 0.12, 0.035); },
  avanzar: () => { tono(420, 0.09, "sine", 0.11); tono(640, 0.09, "sine", 0.11, 0.06); tono(860, 0.12, "sine", 0.12, 0.12); },
  aprobar: () => [523.25, 659.25, 784, 1046.5].forEach((f, i) => tono(f, 0.22, "sine", 0.14, i * 0.09)),
  suspender: () => { tono(440, 0.16, "triangle", 0.12); tono(330, 0.28, "triangle", 0.12, 0.14); },
  // Subir de nivel: el de aprobar y un acorde final más largo
  subirNivel: () => {
    [523.25, 659.25, 784, 1046.5].forEach((f, i) => tono(f, 0.22, "sine", 0.14, i * 0.09));
    [784, 1046.5, 1318.5].forEach((f) => tono(f, 0.6, "sine", 0.08, 0.42));
  },
};

export const estaSilenciado = silenciado;
export function alternarSilencio(): boolean {
  const ahora = !silenciado();
  try { localStorage.setItem(CLAVE, ahora ? "off" : "on"); } catch { /* sin almacenamiento: solo esta vez */ }
  if (!ahora) { desbloquear(); sonido.clic(); }
  return ahora;
}
