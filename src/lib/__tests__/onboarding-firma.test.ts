// Firmar el contrato (pieza 2, 27 nov): las casillas obligatorias, el nombre escrito como firma y lo que se guarda.
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { anexoDe } from "@/lib/contratos/anexo";
import { textoContrato, textoPlano, VERSION_CONTRATO } from "@/lib/contratos/textos";
import { mismoNombre, prepararFirma } from "@/lib/onboarding/firma";

const anexo = anexoDe({
  perfil: { email: "ana@ejemplo.com", fecha_alta: "2026-11-02T09:00:00Z" },
  onboarding: { programa: "grupal", datos_en: "x", agencia_vista_en: null, nombre_completo: "Ana García López", whatsapp: "+34600000000",
    pais: "España", direccion: "Calle Mayor 1", ciudad: "Madrid", region: null, codigo_postal: null, compra_como: "persona",
    empresa_nombre: null, empresa_cargo: null, mayor_edad: true, forma_pago: "unico" },
  suscripcion: null,
});
const base = { leido: true, prueba: true, electronico: true, cargos: false, nombre_firma: "Ana García López" };
const firmar = (f: Partial<typeof base>, a = anexo) =>
  prepararFirma({ casillas: { ...base, ...f }, nombreCompleto: "Ana García López", anexo: a, ip: "203.0.113.7", navegador: "Prueba/1.0" });

describe("prepararFirma", () => {
  it("sin «He leído el contrato» no firma", () => {
    const r = firmar({ leido: false });
    expect(r.ok).toBe(false);
    expect(!r.ok && r.error.mensaje).toBe("Marca que has leído el contrato.");
  });
  it("sin la prueba de 14 días o sin aceptar lo electrónico no firma", () => {
    expect(firmar({ prueba: false }).ok).toBe(false);
    const r = firmar({ electronico: false });
    expect(!r.ok && r.error.mensaje).toBe("Acepta firmar y recibir el contrato en formato electrónico.");
  });
  it("a plazos hace falta autorizar los cargos; en pago único, no", () => {
    const plazos = { ...anexo, formaPago: "plazos" as const, cuotas: [{ fecha: "2026-11-02", centimos: 70_000 }] };
    const r = firmar({}, plazos);
    expect(!r.ok && r.error.mensaje).toBe("Autoriza los cargos de las cuotas para firmar.");
    expect(firmar({ cargos: true }, plazos).ok).toBe(true);
    expect(firmar({}).ok).toBe(true);
  });
  it("el nombre escrito tiene que ser el nombre completo", () => {
    const r = firmar({ nombre_firma: "Ana" });
    expect(!r.ok && r.error.mensaje).toBe("Escribe tu nombre completo tal como aparece arriba.");
  });
  it("guarda la versión, el SHA-256 del texto exacto, el Anexo A, la IP y el navegador", () => {
    const r = firmar({ nombre_firma: "  ana  garcia   LÓPEZ " });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.datos.version).toBe(VERSION_CONTRATO);
    expect(r.datos.programa).toBe("grupal");
    expect(r.datos.texto_sha256).toBe(createHash("sha256").update(textoPlano(textoContrato("grupal"))).digest("hex"));
    expect(r.datos.anexo).toEqual(anexo);
    expect(r.datos.ip).toBe("203.0.113.7");
    expect(r.datos.navegador).toBe("Prueba/1.0");
    expect(r.datos.nombre_firma).toBe("ana garcia LÓPEZ");
  });
});

describe("mismoNombre", () => {
  it("no cuentan mayúsculas, tildes ni espacios de más", () => {
    expect(mismoNombre("José Pérez", "jose  perez")).toBe(true);
    expect(mismoNombre("José Pérez", "José")).toBe(false);
  });
});
