"use server";
// Panel → Tests (Cristian, 3 nov): crear, editar, publicar y borrar los tests sin pasar por el chat. Editor y admin
// (la tabla tests ya solo deja a esos roles: RLS). Las preguntas, a mano; aquí solo se comprueban y se guardan.
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { perfilParaAccion } from "@/lib/dal";
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";
import { esquemaTest, type TestEditor } from "@/lib/tests/esquema";
import { fallo, type Resultado } from "@/lib/validacion";

export async function guardarTest(test: TestEditor): Promise<Resultado<{ id: string }>> {
  const yo = await perfilParaAccion("editor", "admin");
  if (!yo) return fallo("sin_permiso", "Solo el equipo puede editar tests.");
  const d = esquemaTest.safeParse(test);
  if (!d.success) return fallo("datos", d.error.issues[0]?.message ?? "Revisa el test.");
  const t = d.data;
  const fila = {
    titulo: t.titulo,
    modulo_id: "modulo" in t.destino ? t.destino.modulo : null,
    nivel: "nivel" in t.destino ? t.destino.nivel : null,
    preguntas: t.preguntas,
    estado: t.publicado ? "publicada" : "borrador",
  };
  const supabase = await clienteServidor();
  const r = t.id
    ? await supabase.from("tests").update(fila).eq("id", t.id).select("id").single()
    : await supabase.from("tests").insert(fila).select("id").single();
  if (r.error?.code === "23505") return fallo("repetido", "Ya hay un test para ese módulo o ese nivel. Edita el que existe.");
  if (r.error || !r.data) return fallo("error", "No se ha podido guardar el test.");
  await clienteAdmin().from("auditoria").insert({ quien: yo.id, accion: t.id ? "test_editado" : "test_nuevo", objeto: `test:${r.data.id}`, despues: { titulo: t.titulo, preguntas: t.preguntas.length, estado: fila.estado } });
  revalidatePath("/admin/tests");
  return { ok: true, datos: { id: r.data.id } };
}

export async function borrarTest(id: string): Promise<Resultado> {
  const yo = await perfilParaAccion("editor", "admin");
  if (!yo) return fallo("sin_permiso", "Solo el equipo puede borrar tests.");
  if (!z.uuid().safeParse(id).success) return fallo("datos", "Test no válido.");
  const supabase = await clienteServidor();
  const { error } = await supabase.from("tests").delete().eq("id", id);
  if (error) return fallo("error", "No se ha podido borrar el test.");
  await clienteAdmin().from("auditoria").insert({ quien: yo.id, accion: "test_borrado", objeto: `test:${id}` });
  revalidatePath("/admin/tests");
  return { ok: true, datos: undefined };
}
