"use server";
// «Entendido» del popup de sanción: ver_sancion() solo marca como vista la del propio alumno.
import { z } from "zod";
import { perfilParaAccion } from "@/lib/dal";
import { clienteServidor } from "@/lib/supabase/servidor";

export async function entenderSancion(id: string): Promise<void> {
  if (!z.uuid().safeParse(id).success || !(await perfilParaAccion("alumno"))) return;
  await (await clienteServidor()).rpc("ver_sancion", { p_id: id });
}
