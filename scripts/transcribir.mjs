// Transcripción en local con Whisper (plan técnico §8.4): gratis, en tu ordenador. Luego se pega el texto en la pestaña
// Transcripción del editor de clase.
// Uso: node scripts/transcribir.mjs <carpeta-o-archivo> [--modelo ~/.cache/hyperframes/whisper/models/ggml-medium.bin]
// Por cada vídeo o audio: ffmpeg lo pasa a WAV (16 kHz, mono) → whisper-cli en español → <nombre>.txt al lado, sin marcas
// de tiempo (Cristian, 30 oct). Salta los que ya tienen su .txt. Hace falta whisper-cli (whisper.cpp) y ffmpeg.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { basename, extname, join, resolve } from "node:path";

const VIDEOS = [".mp4", ".mov", ".m4v", ".mkv", ".webm", ".avi"];
const AUDIOS = [".m4a", ".mp3", ".aiff", ".aif", ".wav"];
const MODELO_POR_DEFECTO = join(homedir(), ".cache/hyperframes/whisper/models/ggml-medium.bin");

const args = process.argv.slice(2);
const iModelo = args.indexOf("--modelo");
const modelo = resolve((iModelo >= 0 ? args[iModelo + 1] ?? "" : MODELO_POR_DEFECTO).replace(/^~(?=\/)/, homedir()));
const entrada = args.filter((a, i) => !a.startsWith("--") && !(iModelo >= 0 && i === iModelo + 1))[0];

function parar(mensaje) {
  console.error(mensaje);
  process.exit(1);
}
if (!entrada) parar("Uso: node scripts/transcribir.mjs <carpeta-o-archivo> [--modelo ruta/al/ggml-medium.bin]");
if (!existsSync(entrada)) parar(`No existe: ${entrada}`);
if (!existsSync(modelo)) parar(`No encuentro el modelo de Whisper: ${modelo} (pásalo con --modelo).`);
for (const [programa, ayuda] of [["ffmpeg", "-version"], ["whisper-cli", "--help"]])
  if (spawnSync(programa, [ayuda], { stdio: "ignore" }).error) parar(`Falta ${programa}. En Mac: brew install ${programa === "ffmpeg" ? "ffmpeg" : "whisper-cpp"}`);

const valido = (f) => [...VIDEOS, ...AUDIOS].includes(extname(f).toLowerCase());
const ruta = resolve(entrada);
const archivos = statSync(ruta).isDirectory()
  ? readdirSync(ruta).filter((f) => !f.startsWith(".") && valido(f)).sort().map((f) => join(ruta, f))
  : valido(ruta) ? [ruta] : [];
if (!archivos.length) parar(`No hay vídeos ni audios (${[...VIDEOS, ...AUDIOS].join(", ")}) en ${entrada}.`);

const tmp = mkdtempSync(join(tmpdir(), "transcribir-"));
let hechos = 0, saltados = 0, fallos = 0;
try {
  for (const archivo of archivos) {
    const salida = archivo.slice(0, -extname(archivo).length);   // clase.mp4 → clase(.txt)
    if (existsSync(`${salida}.txt`)) {
      console.log(`· Ya tiene .txt, lo salto: ${basename(archivo)}`);
      saltados++;
      continue;
    }
    const wav = join(tmp, "audio.wav");
    const inicio = Date.now();
    try {
      // execFileSync (sin shell): un nombre de archivo con espacios o comillas no rompe nada
      execFileSync("ffmpeg", ["-nostdin", "-loglevel", "error", "-y", "-i", archivo, "-ar", "16000", "-ac", "1", "-c:a", "pcm_s16le", wav], { stdio: "inherit" });
      execFileSync("whisper-cli", ["-m", modelo, "-l", "es", "-otxt", "-of", salida, "-f", wav, "-np"], { stdio: ["ignore", "ignore", "inherit"] });
      // Whisper deja una línea por trozo, con un espacio delante: se limpia y se quitan las vacías
      const texto = readFileSync(`${salida}.txt`, "utf8").split("\n").map((l) => l.trim()).filter(Boolean).join("\n");
      writeFileSync(`${salida}.txt`, `${texto}\n`);
      console.log(`✓ ${basename(archivo)} → ${basename(salida)}.txt (${texto.length} caracteres, ${Math.round((Date.now() - inicio) / 1000)} s)`);
      hechos++;
    } catch (e) {
      console.error(`✗ ${basename(archivo)}: ${e instanceof Error ? e.message : e}`);
      fallos++;
    } finally {
      rmSync(wav, { force: true });
    }
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
console.log(`\nHechos: ${hechos} · ya tenían .txt: ${saltados} · con error: ${fallos}. Pega cada .txt en la pestaña Transcripción de su clase.`);
process.exit(fallos ? 1 : 0);
