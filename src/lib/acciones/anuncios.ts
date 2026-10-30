"use server";
// Panel → Anuncios (plan §8.6): crear, programar (desde/hasta, hora de Nueva York) y apagar. Solo admin. Salen en Inicio.
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { perfilParaAccion } from "@/lib/dal";
import { finDelDiaNY, inicioDelDiaNY } from "@/lib/horario";
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";
import { fallo, type Resultado } from "@/lib/validacion";

const fecha = z.string().trim().refine((f) => f === "" || /^\d{4}-\d{2}-\d{2}$/.test(f), "Fecha no válida").transform((f) => f || null);
const esquema = z.object({
  titulo: z.string().trim().min(2, "Escribe un título").max(120, "El título es demasiado largo"),
  texto: z.string().trim().min(2, "Escribe el texto").max(600, "El texto es demasiado largo (máximo 600)"),
  enlace: z.string().trim().max(500).refine((e) => e === "" || /^(https:\/\/[^\s]+\.[^\s]+|\/[^\s]*)$/.test(e), "El enlace empieza por https:// o por /").transform((e) => e || null),
  desde: fecha,
  hasta: fecha,
});

export async function guardarAnuncio(_: unknown, form: FormData): Promise<Resultado<{ id: string }>> {
  const yo = await perfilParaAccion("admin");
  if (!yo) return fallo("sin_permiso", "Solo el admin puede publicar anuncios.");
  const datos = esquema.safeParse({ titulo: form.get("titulo"), texto: form.get("texto"), enlace: form.get("enlace") ?? "", desde: form.get("desde") ?? "", hasta: form.get("hasta") ?? "" });
  if (!datos.success) return fallo("datos", datos.error.issues[0]?.message ?? "Revisa el anuncio.");
  const d = datos.data;
  const desde = d.desde ? inicioDelDiaNY(d.desde) : new Date();
  const hasta = d.hasta ? finDelDiaNY(d.hasta) : null;
  if (hasta && hasta <= desde) return fallo("datos", "«Hasta» tiene que ser después de «Desde».");
  const supabase = await clienteServidor();
  const { data, error } = await supabase.from("anuncios")
    .insert({ titulo: d.titulo, texto: d.texto, enlace: d.enlace, desde: desde.toISOString(), hasta: hasta?.toISOString() ?? null, creado_por: yo.id })
    .select("id").single();
  if (error || !data) return fallo("error", "No se ha podido guardar el anuncio.");
  await clienteAdmin().from("auditoria").insert({ quien: yo.id, accion: "anuncio_nuevo", objeto: `anuncio:${data.id}`, despues: d });
  revalidatePath("/admin/anuncios");
  return { ok: true, datos: { id: data.id } };
}

export async function apagarAnuncio(id: string, activo: boolean): Promise<Resultado> {
  const yo = await perfilParaAccion("admin");
  if (!yo) return fallo("sin_permiso", "Solo el admin puede cambiar anuncios.");
  if (!z.uuid().safeParse(id).success) return fallo("datos", "Anuncio no válido.");
  const supabase = await clienteServidor();
  const { error } = await supabase.from("anuncios").update({ activo }).eq("id", id);
  if (error) return fallo("error", "No se ha podido cambiar el anuncio.");
  await clienteAdmin().from("auditoria").insert({ quien: yo.id, accion: activo ? "anuncio_encendido" : "anuncio_apagado", objeto: `anuncio:${id}` });
  revalidatePath("/admin/anuncios");
  return { ok: true, datos: undefined };
}
