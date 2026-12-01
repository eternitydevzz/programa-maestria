// Datos del paso 1 de «Antes de empezar» (pieza 2, 27 nov): lo justo para el Anexo A del contrato (Jose: «poner lo
// justo»). Sin dependencias de servidor: se prueba con Vitest. El completo elige Grupal o VIP; el Club no elige: firma el
// contrato del Club (5b, 1 dic). DNI o pasaporte obligatorio para todos (5b).
import { z } from "zod";

const texto = (max: number, falta: string) => z.string().trim().min(1, falta).max(max, "Es demasiado largo");
const opcional = (max: number) => z.string().trim().max(max, "Es demasiado largo").transform((v) => v || null);

export function esquemaDatosPara(plan: "membresia" | "completo" | null) {
  return z.object({
    nombre_completo: z.string().trim().min(3, "Escribe tu nombre completo").max(120, "Es demasiado largo"),
    whatsapp: texto(30, "Escribe tu WhatsApp"),
    pais: texto(60, "Escribe tu país"),
    direccion: texto(160, "Escribe tu dirección"),
    ciudad: texto(80, "Escribe tu ciudad"),
    region: opcional(80),
    codigo_postal: opcional(20),
    compra_como: z.enum(["persona", "empresa"], { error: "Elige si compras como persona o como empresa" }),
    empresa_nombre: opcional(120),
    empresa_cargo: opcional(80),
    dni: z.string().trim().min(1, "Escribe tu DNI o pasaporte").min(3, "El DNI o pasaporte es demasiado corto").max(40, "Es demasiado largo"),
    mayor_edad: z.literal(true, { error: "Debes ser mayor de 18 años" }),
    programa: plan === "completo"
      ? z.enum(["grupal", "vip"], { error: "Elige qué programa contrataste" })
      : z.unknown().transform(() => "club" as const),
    forma_pago: z.enum(["unico", "plazos"]).nullable().catch(null),
  }).superRefine((d, ctx) => {
    if (d.compra_como === "empresa" && (!d.empresa_nombre || d.empresa_nombre.length < 2)) {
      ctx.addIssue({ code: "custom", path: ["empresa_nombre"], message: "Escribe el nombre de la empresa" });
    }
  });
}
export type DatosOnboarding = z.infer<ReturnType<typeof esquemaDatosPara>>;
