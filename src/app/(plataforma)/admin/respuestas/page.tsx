import type { Metadata } from "next";
import { Suspense } from "react";
import { PanelRespuestas, type RespuestaPanel } from "@/components/panel/respuestas/PanelRespuestas";
import { exigirRol } from "@/lib/dal";
import { catalogoDe } from "@/lib/datos/comun";
import { porcentajeSinIA } from "@/lib/maestro/maestro";
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Respuestas de Maestro" };

// Panel → Respuestas de Maestro (Fase 6 · A3a, plan §8.4): editor y admin. Las respuestas se leen con la sesión (RLS
// «editor y admin escriben»). El % resuelto sin IA sale de preguntas_maestro, que el editor no puede leer (RLS: solo el
// alumno las suyas y el admin): se cuenta con la clave del servidor y solo se devuelven dos números, sin preguntas.
// Preguntas de los últimos 30 días: total y las resueltas con una respuesta guardada (solo los dos números)
async function contar30Dias() {
  const desde = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const admin = clienteAdmin();
  const [total, texto] = await Promise.all([
    admin.from("preguntas_maestro").select("id", { count: "exact", head: true }).gte("fecha", desde),
    admin.from("preguntas_maestro").select("id", { count: "exact", head: true }).gte("fecha", desde).eq("fuente", "texto"),
  ]);
  return { total: total.count ?? 0, texto: texto.count ?? 0 };
}

async function Contenido() {
  const yo = await exigirRol("editor", "admin");
  const supabase = await clienteServidor();
  const [{ data }, cat, cuenta] = await Promise.all([
    supabase.from("respuestas_guardadas").select("id, pregunta, variantes, respuesta, clase_id, modulo_id, origen, estado, usos, util_si, util_no").order("pregunta").limit(2000),
    catalogoDe(yo),
    contar30Dias(),
  ]);
  const respuestas: RespuestaPanel[] = (data ?? []).map((r) => ({
    id: r.id, pregunta: r.pregunta, variantes: r.variantes ?? [], respuesta: r.respuesta, claseId: r.clase_id, moduloId: r.modulo_id,
    origen: r.origen, estado: r.estado, usos: r.usos, utilSi: r.util_si, utilNo: r.util_no,
  }));
  const modulos = cat.modulos.map((m) => ({
    id: m.id, codigo: m.codigo, titulo: m.titulo,
    clases: cat.clases.filter((c) => c.modulo_id === m.id).map((c) => ({ id: c.id, num: c.num, titulo: c.titulo })),
  }));
  return <PanelRespuestas inicial={respuestas} modulos={modulos} sinIA={porcentajeSinIA(cuenta)} preguntas30={cuenta.total} />;
}

export default function PaginaRespuestas() {
  return (
    <Suspense fallback={<p className="cargando">Cargando las respuestas…</p>}>
      <Contenido />
    </Suspense>
  );
}
