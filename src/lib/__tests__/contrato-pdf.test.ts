// PDF del contrato (pieza 2, 27 nov): el texto entero, el Anexo A y las firmas. Se genera al descargarlo (como los
// certificados); el borrador sin firmar se puede descargar antes de firmar (cláusula 8.3).
import { PDFDocument } from "pdf-lib";
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { anexoDe } from "@/lib/contratos/anexo";
import { crearPdfContrato } from "@/lib/contratos/pdf";
import { textoContrato, VERSION_CONTRATO } from "@/lib/contratos/textos";

const anexo = anexoDe({
  perfil: { email: "ana@ejemplo.com", fecha_alta: "2026-11-02T09:00:00Z" },
  onboarding: { programa: "vip", datos_en: "2026-11-27T10:00:00Z", agencia_vista_en: null, nombre_completo: "Ana García López",
    whatsapp: "+34600000000", pais: "España", direccion: "Calle Mayor 1", ciudad: "Madrid", region: null, codigo_postal: "28001",
    compra_como: "persona", empresa_nombre: null, empresa_cargo: null, mayor_edad: true, forma_pago: "unico" },
  suscripcion: null,
});
const firma = { nombreFirma: "Ana García López", firmadoEn: "2026-11-27T10:10:00Z", ip: "203.0.113.7", sha256: "a".repeat(64) };
// Cada PDF (con las fuentes Inter) tarda ~4 s; con la suite entera en paralelo pasaba a veces de los 5 s de Vitest.
const LIMITE_PDF_MS = 20_000;

describe("crearPdfContrato", () => {
  it("firmado: un PDF de varias páginas con su título y quién firmó", async () => {
    const bytes = await crearPdfContrato({ texto: textoContrato("vip"), anexo, firma });
    expect(new TextDecoder().decode(bytes.slice(0, 4))).toBe("%PDF");
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBeGreaterThanOrEqual(5);
    expect(doc.getTitle()).toBe(`Contrato Código Maestria VIP ${VERSION_CONTRATO}`);
    expect(doc.getSubject()).toBe("Firmado por Ana García López el 2026-11-27");
  }, LIMITE_PDF_MS);
  it("borrador: sin firma", async () => {
    const doc = await PDFDocument.load(await crearPdfContrato({ texto: textoContrato("grupal"), anexo: { ...anexo, programa: "grupal" }, firma: null }));
    expect(doc.getTitle()).toBe(`Contrato Código Maestria Grupal ${VERSION_CONTRATO}`);
    expect(doc.getSubject()).toBe("Borrador sin firmar");
  }, LIMITE_PDF_MS);
  it("Club (5b): su contrato con la cuota de la suscripción", async () => {
    const club = { ...anexo, programa: "club" as const, precioTotal: 4_700, renovacion: "mes" as const, fin: "", cuotas: [] };
    const doc = await PDFDocument.load(await crearPdfContrato({ texto: textoContrato("club"), anexo: club, firma }));
    expect(doc.getTitle()).toBe(`Contrato Código Maestria Club ${VERSION_CONTRATO}`);
  }, LIMITE_PDF_MS);
});
