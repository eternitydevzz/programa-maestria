// Firmar el contrato (pieza 2, 27 nov): comprueba las casillas y el nombre escrito y prepara la fila que se guarda.
// Sin red ni base de datos: se prueba con Vitest. La acción del servidor (acciones/onboarding.ts) solo la llama y guarda.
import { createHash } from "node:crypto";
import type { Anexo } from "@/lib/contratos/anexo";
import { textoContrato, textoPlano, VERSION_CONTRATO, type Programa } from "@/lib/contratos/textos";
import { fallo, type Resultado } from "@/lib/validacion";

export type Casillas = { leido: boolean; prueba: boolean; electronico: boolean; cargos: boolean; nombre_firma: string };
export type FilaContratoNueva = {
  programa: Programa; version: string; texto_sha256: string; anexo: Anexo; nombre_firma: string; ip: string; navegador: string;
};

const normal = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
export const mismoNombre = (completo: string, escrito: string): boolean => normal(completo) === normal(escrito) && normal(escrito).length >= 3;

export function prepararFirma(e: { casillas: Casillas; nombreCompleto: string; anexo: Anexo; ip: string; navegador: string }): Resultado<FilaContratoNueva> {
  const c = e.casillas;
  if (!c.leido) return fallo("leido", "Marca que has leído el contrato.");
  if (!c.prueba) return fallo("prueba", e.anexo.programa === "club" ? "Marca que entiendes que no hay reembolsos y que puedes cancelar cuando quieras." : "Marca que entiendes la prueba de 14 días y la garantía.");
  if (!c.electronico) return fallo("electronico", "Acepta firmar y recibir el contrato en formato electrónico.");
  if (e.anexo.formaPago === "plazos" && e.anexo.cuotas.length > 0 && !c.cargos) return fallo("cargos", "Autoriza los cargos de las cuotas para firmar.");
  if (!mismoNombre(e.nombreCompleto, c.nombre_firma)) return fallo("nombre", "Escribe tu nombre completo tal como aparece arriba.");
  const texto = textoContrato(e.anexo.programa);
  return {
    ok: true,
    datos: {
      programa: e.anexo.programa,
      version: VERSION_CONTRATO,
      texto_sha256: createHash("sha256").update(textoPlano(texto)).digest("hex"),
      anexo: e.anexo,
      nombre_firma: c.nombre_firma.replace(/\s+/g, " ").trim().slice(0, 120),
      ip: e.ip.slice(0, 64),
      navegador: e.navegador.slice(0, 400),
    },
  };
}
