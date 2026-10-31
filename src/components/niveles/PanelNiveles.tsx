// Las dos piezas del panel con sus datos (solo admin): emitir a mano en la ficha del alumno y la tabla de niveles en
// Ajustes. Las coloca el director (D6). Leen con la sesión: RLS deja al admin ver los certificados de todos.
import { usuarioActual } from "@/lib/dal";
import { CLAVES_NIVEL } from "@/lib/niveles/insignias";
import type { FilaNivel } from "@/lib/niveles/niveles";
import { clienteServidor } from "@/lib/supabase/servidor";
import { AjustesNiveles } from "./AjustesNiveles";
import { EmitirCertificado } from "./EmitirCertificado";

export async function EmitirCertificadoPanel({ alumno }: { alumno: string }) {
  const yo = await usuarioActual();
  if (yo?.rol !== "admin") return null;
  const supabase = await clienteServidor();
  const [p, tabla, certs] = await Promise.all([
    supabase.from("perfiles").select("nombre, tratamiento, rol").eq("id", alumno).maybeSingle(),
    supabase.rpc("tabla_niveles"),
    supabase.from("certificados").select("nivel").eq("alumno_id", alumno),
  ]);
  if (!p.data || p.data.rol !== "alumno") return null;
  return (
    <EmitirCertificado
      alumno={alumno}
      nombre={p.data.nombre}
      tiene={CLAVES_NIVEL.filter((k) => (certs.data ?? []).some((c) => c.nivel === k))}
      tabla={(tabla.data ?? []) as FilaNivel[]}
      femenino={p.data.tratamiento === "femenino"}
    />
  );
}

export async function AjustesNivelesPanel() {
  const yo = await usuarioActual();
  if (yo?.rol !== "admin") return null;
  const supabase = await clienteServidor();
  const { data } = await supabase.from("ajustes").select("valor").eq("clave", "niveles").maybeSingle();
  return <AjustesNiveles tabla={(data?.valor ?? []) as FilaNivel[]} />;
}
