// Carreras (mejora 17, contrato C6): convierte data/carreras/temporada-N.json, ya aprobado por Cristian (D16), en el SQL de
// la temporada (su fila y sus 360 preguntas) y lo IMPRIME por pantalla; el orquestador lo guarda como migración.
// La temporada dura 60 días: termina = empieza + 59 (P13, días de Nueva York).
// Uso: node scripts/carreras-a-sql.mjs 1 > supabase/migrations/<fecha>_carreras_temporada_1.sql
//
// temporada-N.json: { "temporada": 1, "empieza": "AAAA-MM-DD",
//   "preguntas": [{ "modo": "superviviente", "nivel": 1, "rotacion": 1, "p": "…", "o": ["…","…","…","…"], "c": 0, "fuente": "M02-04" }, …] }
import { readFileSync } from "node:fs";
import { join } from "node:path";

export const TOTAL = { superviviente: [5, 15, 30], hardcore: [10, 20, 40] };

// Lista de problemas (vacía = vale): cada modo, nivel y rotación con justo sus preguntas, 4 opciones distintas y la correcta
export function problemas(x) {
  const p = [];
  if (!Number.isInteger(x.temporada) || x.temporada < 1) p.push("temporada: número desde 1");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(x.empieza ?? "")) p.push("empieza: AAAA-MM-DD");
  const cuenta = {};
  (x.preguntas ?? []).forEach((q, i) => {
    const n = `pregunta ${i + 1}`;
    if (!TOTAL[q.modo] || ![1, 2, 3].includes(q.nivel) || ![1, 2, 3].includes(q.rotacion)) { p.push(`${n}: modo, nivel o rotación no válidos`); return; }
    const k = `${q.modo}-${q.nivel}-${q.rotacion}`; cuenta[k] = (cuenta[k] ?? 0) + 1;
    if (typeof q.p !== "string" || q.p.length < 5 || q.p.length > 400) p.push(`${n}: texto de 5 a 400 caracteres`);
    if (!Array.isArray(q.o) || q.o.length !== 4 || new Set(q.o.map((o) => String(o).trim().toLowerCase())).size !== 4) p.push(`${n}: 4 opciones distintas`);
    if (!Number.isInteger(q.c) || q.c < 0 || q.c > 3) p.push(`${n}: correcta entre 0 y 3`);
  });
  for (const [modo, totales] of Object.entries(TOTAL)) for (const nivel of [1, 2, 3]) for (const r of [1, 2, 3]) {
    const k = `${modo}-${nivel}-${r}`, quiere = totales[nivel - 1];
    if ((cuenta[k] ?? 0) !== quiere) p.push(`${k}: tiene ${cuenta[k] ?? 0} preguntas (deben ser ${quiere})`);
  }
  return p;
}

const lit = (s) => `'${String(s).replace(/'/g, "''")}'`;
const masDias = (dia, n) => new Date(Date.parse(`${dia}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

export function sqlTemporada(x) {
  const mal = problemas(x);
  if (mal.length) throw new Error(`temporada-${x.temporada}.json no vale:\n- ${mal.join("\n- ")}`);
  const orden = {};
  const filas = x.preguntas.map((q) => {
    const k = `${q.modo}-${q.nivel}-${q.rotacion}`; orden[k] = (orden[k] ?? 0) + 1;
    return `(${x.temporada}, ${lit(q.modo)}, ${q.nivel}, ${q.rotacion}, ${orden[k]}, ${lit(q.p)}, ${lit(JSON.stringify(q.o))}::jsonb, ${q.c}, ${q.fuente ? lit(q.fuente) : "null"})`;
  });
  return `-- Carreras · temporada ${x.temporada} (del ${x.empieza} al ${masDias(x.empieza, 59)}, Nueva York). Generado con
-- scripts/carreras-a-sql.mjs desde data/carreras/temporada-${x.temporada}.json, aprobado por Cristian (D16).
insert into public.carreras_temporadas (numero, empieza, termina) values (${x.temporada}, '${x.empieza}', '${masDias(x.empieza, 59)}');
insert into public.carreras_preguntas (temporada, modo, nivel, rotacion, orden, p, o, c, fuente) values
${filas.join(",\n")};
`;
}

// Preguntas de más para una temporada ya cargada (Cristian, 2 dic: «el doble»): temporada-N-extra.json trae otra tanda
// con justo sus preguntas por ronda y se insertan detrás de las que ya hay (orden desde total + 1). Así cada ronda tiene el
// doble de las que se juegan y carrera_empezar() saca una selección al azar en cada intento.
export function sqlExtra(x) {
  const mal = problemas(x);
  if (mal.length) throw new Error(`temporada-${x.temporada}-extra.json no vale:\n- ${mal.join("\n- ")}`);
  const orden = {};
  const filas = x.preguntas.map((q) => {
    const k = `${q.modo}-${q.nivel}-${q.rotacion}`; orden[k] = (orden[k] ?? TOTAL[q.modo][q.nivel - 1]) + 1;
    return `(${x.temporada}, ${lit(q.modo)}, ${q.nivel}, ${q.rotacion}, ${orden[k]}, ${lit(q.p)}, ${lit(JSON.stringify(q.o))}::jsonb, ${q.c}, ${q.fuente ? lit(q.fuente) : "null"})`;
  });
  return `-- Carreras · temporada ${x.temporada}: ${x.preguntas.length} preguntas más (el doble por ronda). Generado con
-- scripts/carreras-a-sql.mjs --extra desde data/carreras/temporada-${x.temporada}-extra.json, aprobado por Cristian.
insert into public.carreras_preguntas (temporada, modo, nivel, rotacion, orden, p, o, c, fuente) values
${filas.join(",\n")};
`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const n = Number(process.argv[2]);
  if (!Number.isInteger(n) || n < 1) { console.error("Uso: node scripts/carreras-a-sql.mjs <número de temporada> [--extra]"); process.exit(1); }
  const extra = process.argv.includes("--extra");
  const x = JSON.parse(readFileSync(join("data/carreras", `temporada-${n}${extra ? "-extra" : ""}.json`), "utf8"));
  process.stdout.write(extra ? sqlExtra(x) : sqlTemporada(x));
}
