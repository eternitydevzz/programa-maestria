// Avisos de los crons (plan §5.7 y técnico §8.2): fin del completo (14 y 15), fin de un acceso gratis (18 y 23) e
// inactivos (13, más el evento «inactivo» para GHL). Todo a la cola: el cron «emails» los envía. Los opcionales (13, 14
// y 18) respetan avisos_email; los obligatorios (15 y 23) salen siempre. Cada aviso se apunta en avisos_hechos (se
// envíe el email o no): nunca se repite.
import "server-only";
import { avisoFinCompleto, avisoFinGratis, rachaInactiva } from "@/lib/correo/reglas-avisos";
import { enZona, zonaValida } from "@/lib/directos/horario";
import { encolarEmail } from "@/lib/correo/enviar";
import { popupConDefecto } from "@/lib/panel/ajustes-panel";
import { clienteAdmin } from "@/lib/supabase/admin";

// La agenda del popup de subir de plan (Panel → Ajustes → popup_subir_plan; si falta, la de siempre)
async function agenda(): Promise<string> {
  const { data } = await clienteAdmin().from("ajustes").select("valor").eq("clave", "popup_subir_plan").maybeSingle();
  return popupConDefecto(data?.valor).agenda;
}

// true si el aviso es nuevo (y queda apuntado); false si ya se hizo
async function primeraVez(clave: string): Promise<boolean> {
  const { data, error } = await clienteAdmin().from("avisos_hechos").upsert({ clave }, { onConflict: "clave", ignoreDuplicates: true }).select("clave");
  if (error) throw new Error(`avisos_hechos: ${error.message}`);
  return (data?.length ?? 0) > 0;
}

type Alumno = { id: string; nombre: string; email: string; plan: string; acceso_hasta: string | null; acceso_gratis: boolean; via_club: boolean; avisos_email: boolean; ultimo_acceso: string | null; es_prueba: boolean };
const COLUMNAS = "id, nombre, email, plan, acceso_hasta, acceso_gratis, via_club, avisos_email, ultimo_acceso, es_prueba";

// Antes del fin: 14 (completo, 15 y 7 días, también en la plataforma) y 18 (gratis, 7 días)
export async function avisosAntesDelFin(ahora = Date.now()): Promise<{ email14: number; email18: number }> {
  const admin = clienteAdmin();
  const { data } = await admin.from("perfiles").select(COLUMNAS)
    .eq("rol", "alumno").in("estado", ["activo", "aviso_impago", "cancela_al_final"])
    .gt("acceso_hasta", new Date(ahora).toISOString()).lte("acceso_hasta", new Date(ahora + 15 * 86_400_000).toISOString());
  let email14 = 0, email18 = 0;
  let enlaceAgenda: string | null = null;   // se lee una vez, solo si hay algún email 14
  for (const a of (data ?? []) as Alumno[]) {
    if (a.acceso_gratis) {
      if (avisoFinGratis(a.acceso_hasta!, ahora) && (await primeraVez(`18:${a.id}:${a.acceso_hasta}`)) && a.avisos_email) {
        await encolarEmail(18, a.email, `18:${a.id}:${a.acceso_hasta}`, { nombre: a.nombre, accesoHasta: a.acceso_hasta });
        email18++;
      }
      continue;
    }
    if (a.plan !== "completo" || a.via_club) continue;
    const aviso = avisoFinCompleto(a.acceso_hasta!, ahora);
    if (!aviso) continue;
    const clave = `14:${a.id}:${aviso.envio}:${a.acceso_hasta}`;
    if (!(await primeraVez(clave))) continue;
    // El mismo aviso en la plataforma (plan §5.7), salga el email o no
    await admin.from("notificaciones").insert({ alumno_id: a.id, tipo: "fin_programa", texto: `Tu programa completo termina en ${aviso.dias} días. Mira cómo seguir`, enlace: "/planes" });
    if (a.avisos_email) { await encolarEmail(14, a.email, clave, { nombre: a.nombre, dias: aviso.dias, accesoHasta: a.acceso_hasta, agenda: (enlaceAgenda ??= await agenda()) }); email14++; }
  }
  return { email14, email18 };
}

// El día del corte (lo llama el cron «accesos» con los que acaba de pausar): 15 (completo) o 23 (gratis). Obligatorios
export async function avisosDelCorte(ids: string[]): Promise<number> {
  if (!ids.length) return 0;
  const { data } = await clienteAdmin().from("perfiles").select(COLUMNAS).in("id", ids);
  let n = 0;
  for (const a of (data ?? []) as Alumno[]) {
    if (a.acceso_gratis) await encolarEmail(23, a.email, `23:${a.id}:${a.acceso_hasta}`, { nombre: a.nombre });
    else if (a.plan === "completo") await encolarEmail(15, a.email, `15:${a.id}:${a.acceso_hasta}`, { nombre: a.nombre });
    else continue;   // fin de una cancelación del Club: ya recibió el 17 al cancelar
    n++;
  }
  return n;
}

// Cron «inactivos» (diario): 7 días sin entrar → email 13 (una vez por racha) y evento «inactivo» para GHL (no de prueba)
export async function inactivos(ahora = Date.now()): Promise<{ email13: number; ghl: number }> {
  const admin = clienteAdmin();
  const { data } = await admin.from("perfiles").select(COLUMNAS)
    .eq("rol", "alumno").in("estado", ["activo", "aviso_impago", "cancela_al_final"])
    .lte("ultimo_acceso", new Date(ahora - 7 * 86_400_000).toISOString());
  let email13 = 0, ghl = 0;
  for (const a of (data ?? []) as Alumno[]) {
    const racha = rachaInactiva(a.ultimo_acceso, ahora);
    if (!racha) continue;
    const clave = `13:${a.id}:${racha}`;
    if (!(await primeraVez(clave))) continue;
    if (a.avisos_email) { await encolarEmail(13, a.email, clave, { nombre: a.nombre }); email13++; }
    if (!a.es_prueba) { await admin.from("eventos_ghl").insert({ tipo: "inactivo", datos: { email: a.email, nombre: a.nombre, plan: a.plan, ultimo_acceso: a.ultimo_acceso } }); ghl++; }
  }
  return { email13, ghl };
}

// Cron «directos» (cada 15 min; en vercel.json en la Fase C): email 10 una hora antes de cada directo, a quien tiene el
// completo con acceso y los avisos activados. La clave de la cola (10:directo:alumno) evita repetir
export async function avisosDirectos(ahora = Date.now()): Promise<{ email10: number }> {
  const admin = clienteAdmin();
  const { data: directos } = await admin.from("directos").select("id, titulo, inicio")
    .gt("inicio", new Date(ahora).toISOString()).lte("inicio", new Date(ahora + 60 * 60_000).toISOString());
  if (!directos?.length) return { email10: 0 };
  const { data: alumnos } = await admin.from("perfiles").select("id, nombre, email, zona_horaria, plan, estado, acceso_hasta, avisos_email")
    .eq("rol", "alumno").eq("plan", "completo").eq("avisos_email", true).in("estado", ["activo", "aviso_impago", "cancela_al_final"]);
  const conAcceso = (alumnos ?? []).filter((a) => !a.acceso_hasta || new Date(a.acceso_hasta as string).getTime() > ahora);
  let email10 = 0;
  for (const d of directos) {
    for (const a of conAcceso) {
      const zona = zonaValida(a.zona_horaria as string) ? (a.zona_horaria as string) : "America/New_York";
      await encolarEmail(10, a.email as string, `10:${d.id}:${a.id}`, { nombre: a.nombre, titulo: d.titulo, hora: enZona(d.inicio as string, zona).hora, zona });
      email10++;
    }
  }
  return { email10 };
}
