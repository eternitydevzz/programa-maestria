// Aviso «Nueva clase» de Inicio (plan §7.3, maquetas/inicio.html): abajo a la derecha, como el «Nuevo vídeo» de la
// Biblioteca. Enseña la clase más nueva de los últimos 7 días que el alumno tiene abierta (mis_clases_nuevas(), 1003,
// respeta clase_visible). Usa las clases de inicio.css (.nuevo), así que va dentro de .inicio. Lo coloca el director.
import { usuarioActual } from "@/lib/dal";
import { clienteServidor } from "@/lib/supabase/servidor";
import { AvisoNuevaClase } from "./AvisoNuevaClase";

type Nueva = { codigo: string; slug: string; num: string; titulo: string; portada: string | null; publicada_en: string };

export async function NuevaClase() {
  const yo = await usuarioActual();
  if (!yo || yo.rol !== "alumno") return null;
  const supabase = await clienteServidor();
  const { data } = await supabase.rpc("mis_clases_nuevas");
  const c = ((data ?? []) as Nueva[])[0];
  if (!c) return null;
  return (
    <AvisoNuevaClase
      clave={`${c.slug}/${c.num}@${c.publicada_en}`}
      enlace={`/classroom/${c.slug}/${c.num}`}
      titulo={`${c.codigo} · Clase ${c.num} · ${c.titulo}`}
      portada={c.portada}
    />
  );
}
