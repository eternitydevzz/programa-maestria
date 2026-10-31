// Revisión de lo expuesto (Fase 9, plan §16, punto 23): que no se cuele ninguna clave ni ruta del equipo.
// Uso:
//   node --env-file=.env.local scripts/revisar-exposicion.mjs              → archivos (repo, public/ y lo que ve el navegador)
//   node --env-file=.env.local scripts/revisar-exposicion.mjs --url http://localhost:3000   → además, las rutas sin sesión
// Comprueba, sin imprimir nunca un valor secreto:
//  1) Lo que descarga el navegador (.next/static del build; si no hay build, .next/dev/static de next dev) no contiene
//     el valor de ninguna variable secreta del entorno ni nada con forma de clave (Stripe, Anthropic, Resend, JWT de
//     service_role, claves privadas).
//  2) public/ no tiene archivos que no deban servirse (.env, .sql, .pem, .key, copias).
//  3) git no sigue ningún .env salvo .env.example.
//  4) Con --url: sin sesión, el panel no se enseña (redirige o 404) y las rutas de API privadas dan 401/403/404.
// Sale con 1 si algo falla.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const args = process.argv.slice(2);
const iUrl = args.indexOf("--url");
const base = iUrl >= 0 ? args[iUrl + 1]?.replace(/\/$/, "") : null;
const fallos = [];
const ok = (m) => console.log(`✓ ${m}`);
const mal = (m) => { fallos.push(m); console.log(`✗ ${m}`); };

// Variables que NO pueden llegar al navegador: todo lo que no sea público por diseño
const PUBLICAS = new Set(["SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY", "SITE_URL", "STRIPE_API_BASE", "ADMIN_EMAIL"]);
const secretas = Object.entries(process.env)
  .filter(([k, v]) => !PUBLICAS.has(k) && !k.startsWith("NEXT_PUBLIC_") && /SECRET|KEY|TOKEN|CLAVE|PASSWORD|CODIGO/i.test(k) && v && v.length >= 8)
  .map(([k, v]) => ({ k, v }));

// Formas de clave aunque no estén en el entorno de este ordenador
const FORMAS = [
  ["clave secreta de Stripe", /\b(sk|rk)_(live|test)_[A-Za-z0-9]{16,}/],
  ["secreto de webhook de Stripe", /\bwhsec_[A-Za-z0-9]{16,}/],
  ["clave de Anthropic", /\bsk-ant-[A-Za-z0-9_-]{20,}/],
  ["clave de Resend", /\bre_[A-Za-z0-9]{8,}_[A-Za-z0-9]{16,}/],
  ["clave secreta de Supabase", /\bsb_secret_[A-Za-z0-9_-]{16,}/],
  ["clave privada", /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
];
const esServiceRole = (texto) => [...texto.matchAll(/eyJ[A-Za-z0-9_-]{10,}\.(eyJ[A-Za-z0-9_-]{10,})\.[A-Za-z0-9_-]{10,}/g)].some((m) => {
  try { return JSON.parse(Buffer.from(m[1], "base64url").toString()).role === "service_role"; } catch { return false; }
});

function archivos(dir) {
  const salida = [];
  (function recorrer(d) {
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) recorrer(p);
      else salida.push(p);
    }
  })(dir);
  return salida;
}

// 1) Lo que ve el navegador
const carpeta = existsSync(".next/static") ? ".next/static" : existsSync(".next/dev/static") ? ".next/dev/static" : null;
if (!carpeta) mal("No hay archivos del navegador que revisar: haz «npm run build» (o arranca next dev) antes.");
else {
  if (carpeta.includes("/dev/")) console.log(`(Sin build: reviso ${carpeta}, lo que sirve next dev. Para producción, después de «npm run build».)`);
  const lista = archivos(carpeta).filter((f) => /\.(js|css|html|json|txt|map)$/.test(f));
  let encontrados = 0;
  for (const f of lista) {
    const texto = readFileSync(f, "utf8");
    for (const { k, v } of secretas) if (texto.includes(v)) { mal(`El valor de ${k} aparece en ${f}`); encontrados++; }
    for (const [nombre, re] of FORMAS) if (re.test(texto)) { mal(`Algo con forma de ${nombre} aparece en ${f}`); encontrados++; }
    if (esServiceRole(texto)) { mal(`Un JWT de service_role aparece en ${f}`); encontrados++; }
  }
  if (!encontrados) ok(`${lista.length} archivos del navegador revisados (${carpeta}): ninguna de las ${secretas.length} variables secretas ni nada con forma de clave.`);
}

// 2) public/
const prohibidos = archivos("public").filter((f) => /(\.env|\.sql|\.pem|\.key|\.bak|\.dump|\.zip|~)$/i.test(f) || /\/\.env/.test(f));
if (prohibidos.length) prohibidos.forEach((f) => mal(`public/ no debería servir ${f}`));
else ok("public/ sin archivos sensibles (.env, .sql, .pem, .key, copias).");

// 3) git
const seguidos = execFileSync("git", ["ls-files"], { encoding: "utf8" }).split("\n").filter((f) => /(^|\/)\.env/.test(f) && !f.endsWith(".env.example"));
if (seguidos.length) seguidos.forEach((f) => mal(`git sigue ${f}`));
else ok("git no sigue ningún .env (solo .env.example).");

// 4) Rutas sin sesión
if (base) {
  const PANEL = ["/admin", "/admin/contenido", "/admin/respuestas", "/admin/solicitudes", "/admin/entregables", "/admin/contenido/vista/00000000-0000-0000-0000-000000000000"];
  for (const ruta of PANEL) {
    const r = await fetch(base + ruta, { redirect: "manual" }).catch((e) => ({ status: `error ${e.message}`, headers: new Headers() }));
    const destino = r.headers.get("location") ?? "";
    if (r.status === 404 || (r.status >= 300 && r.status < 400 && !destino.includes("/admin"))) ok(`Sin sesión, ${ruta} → ${r.status}${destino ? ` ${destino.replace(base, "")}` : ""}`);
    else mal(`Sin sesión, ${ruta} responde ${r.status}${destino ? ` → ${destino}` : ""}`);
  }
  const API = [
    ["POST", "/api/maestro", { messages: [{ role: "user", content: "hola" }] }],
    ["GET", "/api/recursos/primer-cliente", null],
    ["GET", "/api/archivos/00000000-0000-0000-0000-000000000000", null],
  ];
  for (const [metodo, ruta, cuerpo] of API) {
    const r = await fetch(base + ruta, { method: metodo, redirect: "manual", headers: cuerpo ? { "Content-Type": "application/json" } : {}, body: cuerpo ? JSON.stringify(cuerpo) : undefined })
      .catch((e) => ({ status: `error ${e.message}` }));
    if ([401, 403, 404].includes(r.status) || (r.status >= 300 && r.status < 400)) ok(`Sin sesión, ${metodo} ${ruta} → ${r.status}`);
    else mal(`Sin sesión, ${metodo} ${ruta} responde ${r.status}`);
  }
  // Las cabeceras de seguridad (next.config.ts) llegan
  const r = await fetch(base + "/login").catch(() => null);
  const csp = r?.headers.get("content-security-policy") ?? "";
  if (csp.includes("frame-ancestors 'self'") && csp.includes("object-src 'none'")) ok("La CSP llega (frame-ancestors 'self', object-src 'none').");
  else mal("La CSP no llega en /login.");
  for (const h of ["x-content-type-options", "referrer-policy", "x-frame-options", "permissions-policy"])
    if (r?.headers.get(h)) ok(`Cabecera ${h}: ${r.headers.get(h)}`);
    else mal(`Falta la cabecera ${h}.`);
  if (r?.headers.get("x-powered-by")) mal("Sigue saliendo X-Powered-By.");
  else ok("Sin X-Powered-By.");
}

console.log(fallos.length ? `\n${fallos.length} cosas expuestas o sin proteger.` : "\nNada expuesto.");
process.exit(fallos.length ? 1 : 0);
