// Enlace de entrada de un solo uso para probar en Supabase LOCAL como una cuenta de prueba, sin escribir su clave.
// Uso: node --env-file=.env.local scripts/entrar-local.mjs [admin|editor|luis|alumna|club_a|completo_a|club_b|completo_b|revisor_b|club_c|completo_c]   (sin nada: admin)
// Las cuentas las crea scripts/crear-cuentas-prueba.mjs (también después de un db reset).
// Abre el enlace en el navegador: deja la sesión iniciada (pasa por /crear-clave; no hace falta cambiar la clave).
// Cada enlace nuevo anula el anterior de la misma cuenta. El correo sale de TEST_<CUENTA>_EMAIL en .env.local.
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL ?? "";
if (!/^http:\/\/(127\.0\.0\.1|localhost)/.test(url)) {
  console.error("Este script solo funciona con Supabase local (SUPABASE_URL debe ser 127.0.0.1 o localhost).");
  process.exit(1);
}
const cuenta = (process.argv[2] ?? "admin").toUpperCase();
const email = process.env[`TEST_${cuenta}_EMAIL`];
if (!email) {
  console.error(`No hay TEST_${cuenta}_EMAIL en .env.local (cuentas: admin, editor, luis, alumna, club_a, completo_a, club_b, completo_b, revisor_b, club_c, completo_c; las crea scripts/crear-cuentas-prueba.mjs).`);
  process.exit(1);
}
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const { data, error } = await admin.auth.admin.generateLink({ type: "recovery", email });
if (error) {
  console.error(error.message);
  process.exit(1);
}
console.log(`http://localhost:3000/auth/confirmar?token_hash=${data.properties.hashed_token}&type=recovery`);
