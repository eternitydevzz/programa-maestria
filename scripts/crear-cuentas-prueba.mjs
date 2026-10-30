// Crea (o deja como están) todas las cuentas de prueba de Supabase LOCAL: el equipo, Luis, la alumna y las de cada
// agente (plan §9, entrega 0). Hace falta después de un `supabase db reset`, que borra los usuarios (seed.sql no los crea).
// Uso: node --env-file=.env.local scripts/crear-cuentas-prueba.mjs
// Las contraseñas van en .env.local (TEST_<CUENTA>_EMAIL / TEST_<CUENTA>_CLAVE): reutiliza las que ya hay y genera las
// que faltan; no las escribe en pantalla. Para entrar: node --env-file=.env.local scripts/entrar-local.mjs <cuenta>.
// Si la cuenta ya existe no la toca (ni su perfil): así no se pierde lo que cada uno esté probando.
import { appendFileSync, readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL ?? "";
if (!/^http:\/\/(127\.0\.0\.1|localhost)/.test(url)) {
  console.error("Este script solo funciona con Supabase local (SUPABASE_URL debe ser 127.0.0.1 o localhost).");
  process.exit(1);
}
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });

const seisMeses = () => new Date(new Date().setMonth(new Date().getMonth() + 6)).toISOString();
const alumno = (nombre, plan, origen = "manual") => ({ nombre, rol: "alumno", plan, origen, acceso_hasta: plan === "completo" ? seisMeses() : null });
const CUENTAS = {
  admin: { email: "admin@test.dev", nombre: "Admin de prueba", rol: "admin", plan: null, origen: "manual" },
  editor: { email: "editor-local@test.dev", nombre: "Editor de prueba", rol: "editor", plan: null, origen: "manual" },
  luis: { email: "luis@test.dev", ...alumno("Luis Prueba", "completo") },
  alumna: { email: "alumna@test.dev", ...alumno("Alumna Prueba", "membresia", "solicitud") },
  // Una de cada plan para cada agente: cada uno prueba con las suyas y no cambia las de otro
  club_a: { email: "club-a@test.dev", ...alumno("Club A Prueba", "membresia") },
  completo_a: { email: "completo-a@test.dev", ...alumno("Completo A Prueba", "completo") },
  club_b: { email: "club-b@test.dev", ...alumno("Club B Prueba", "membresia") },
  completo_b: { email: "completo-b@test.dev", ...alumno("Completo B Prueba", "completo") },
  revisor_b: { email: "revisor-b@test.dev", nombre: "Revisor B Prueba", rol: "revisor", plan: null, origen: "manual" },
  club_c: { email: "club-c@test.dev", ...alumno("Club C Prueba", "membresia") },
  completo_c: { email: "completo-c@test.dev", ...alumno("Completo C Prueba", "completo") },
};

const { data: lista, error: errorLista } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
if (errorLista) throw errorLista;

for (const [cuenta, c] of Object.entries(CUENTAS)) {
  const CUENTA = cuenta.toUpperCase();
  const env = readFileSync(".env.local", "utf8");
  let clave = env.match(new RegExp(`^TEST_${CUENTA}_CLAVE=(.+)$`, "m"))?.[1];
  if (!clave) {
    clave = randomBytes(18).toString("base64url");
    appendFileSync(".env.local", `\n# ${c.nombre} de Supabase local (scripts/crear-cuentas-prueba.mjs)\nTEST_${CUENTA}_EMAIL=${c.email}\nTEST_${CUENTA}_CLAVE=${clave}\n`);
  }

  let usuario = lista.users.find((u) => u.email === c.email);
  const nueva = !usuario;
  if (!usuario) {
    const { data, error } = await admin.auth.admin.createUser({ email: c.email, password: clave, email_confirm: true });
    if (error) throw error;
    usuario = data.user;
  }
  const { data: perfil } = await admin.from("perfiles").select("id").eq("id", usuario.id).maybeSingle();
  if (!perfil) {
    const { email, ...datos } = c;
    const { error } = await admin.from("perfiles").insert({ id: usuario.id, email, ...datos, es_prueba: true });
    if (error) throw error;
  }
  console.log(`${cuenta.padEnd(11)} ${c.email.padEnd(24)} ${nueva || !perfil ? "creada" : "ya estaba"}`);
}
console.log("Contraseñas en .env.local. Para entrar: node --env-file=.env.local scripts/entrar-local.mjs <cuenta>");
