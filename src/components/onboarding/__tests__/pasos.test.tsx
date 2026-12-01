// Pantallas del onboarding (mejoras 5 y 5b, 1 dic), pintadas a HTML en el servidor: el aviso antes de firmar dice el texto
// exacto de Cristian y el enlace del grupo de WhatsApp solo sale en su paso.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => undefined }) }));
vi.mock("@/lib/acciones/onboarding", () => ({ firmarContrato: vi.fn(), guardarDatos: vi.fn(), marcarVideoVisto: vi.fn(), marcarGrupoVisto: vi.fn(), terminarOnboarding: vi.fn() }));
import { anexoDe } from "@/lib/contratos/anexo";
import { textoContrato } from "@/lib/contratos/textos";
import { enlaceGrupo } from "@/lib/onboarding/bienvenida";
import { AntesDeEmpezar } from "../AntesDeEmpezar";
import { PasoContrato } from "../PasoContrato";
import { PasoGrupo } from "../PasoGrupo";
import type { EstadoOnboarding } from "@/lib/datos/onboarding";

const GRUPO = "https://chat.whatsapp.com/AbCdEfGhIjKlMnOp12";
const datos = { programa: "club" as const, datos_en: "2026-12-01T10:00:00Z", agencia_vista_en: null, nombre_completo: "Ana García López",
  whatsapp: "+34600000000", pais: "España", direccion: "Calle Mayor 1", ciudad: "Madrid", region: null, codigo_postal: null,
  compra_como: "persona" as const, empresa_nombre: null, empresa_cargo: null, mayor_edad: true, forma_pago: null, dni: "X1234567" };
const anexo = anexoDe({ perfil: { email: "ana@ejemplo.com", fecha_alta: "2026-12-01T09:00:00Z" }, onboarding: datos, suscripcion: { opcion: "club_mensual", inicio: "2026-12-01T09:00:00Z" } });
const estado = (o: Partial<EstadoOnboarding>): EstadoOnboarding => ({ paso: null, datos, firmaContrato: true, eligePrograma: false, whatsappConocido: null,
  texto: textoContrato("club"), anexo, firmado: null, videoUrl: null, grupoUrl: null, ...o });

describe("aviso antes de firmar (5b)", () => {
  it("dice el texto exacto, con «Revisar» y «Firmar»", () => {
    const html = renderToStaticMarkup(<PasoContrato texto={textoContrato("club")} anexo={anexo} nombreCompleto="Ana García López" />);
    expect(html).toContain("Cualquier dato falso será motivo de reembolso y expulsión inmediata, bloqueado para siempre de Código Maestria. ¿Quieres revisar mejor la información?");
    expect(html).toMatch(/<dialog[^>]*>[\s\S]*>Revisar<\/button>[\s\S]*>Firmar<\/button>/);
  });
  it("el Club firma su contrato: sin prueba de 14 días y con la cuota al mes", () => {
    const html = renderToStaticMarkup(<PasoContrato texto={textoContrato("club")} anexo={anexo} nombreCompleto="Ana García López" />);
    expect(html).toContain("Contrato de suscripción Club Código Maestria");
    expect(html).toContain("no hay reembolsos");
    expect(html).not.toContain("prueba de 14 días");
    expect(html).toContain("USD 47 al mes");
  });
});

describe("grupo de WhatsApp (5b)", () => {
  it("solo el paso «grupo» enseña el enlace", () => {
    expect(renderToStaticMarkup(<PasoGrupo url={GRUPO} club />)).toContain(GRUPO);
    for (const paso of ["preguntas", "contrato", "video", "agencia"] as const) {
      expect(renderToStaticMarkup(<AntesDeEmpezar estado={estado({ paso })} nombre="Ana" />)).not.toContain("chat.whatsapp.com");
    }
    expect(renderToStaticMarkup(<AntesDeEmpezar estado={estado({ paso: "grupo", grupoUrl: GRUPO })} nombre="Ana" />)).toContain(GRUPO);
  });
  it("al Club no se le prometen llamadas en vivo", () => {
    expect(renderToStaticMarkup(<PasoGrupo url={GRUPO} club />)).not.toContain("llamadas en vivo");
    expect(renderToStaticMarkup(<PasoGrupo url={GRUPO} club={false} />)).toContain("llamadas en vivo");
  });
  it("solo acepta enlaces de invitación de WhatsApp", () => {
    expect(enlaceGrupo(` ${GRUPO} `)).toBe(GRUPO);
    expect(enlaceGrupo("https://evil.example/chat.whatsapp.com/x")).toBeNull();
    expect(enlaceGrupo(undefined)).toBeNull();
  });
});

describe("pasos en orden (5)", () => {
  it("Tus respuestas → Tu contrato → Bienvenida → Comunidad → Tu agencia", () => {
    const html = renderToStaticMarkup(<AntesDeEmpezar estado={estado({ paso: "video", videoUrl: "https://iframe.mediadelivery.net/embed/1/2" })} nombre="Ana" />);
    const lista = html.slice(html.indexOf("<ol"), html.indexOf("</ol>"));   // el título de arriba también dice «Bienvenida»
    const orden = ["Tus respuestas", "Tu contrato", "Bienvenida", "Comunidad", "Tu agencia"].map((t) => lista.indexOf(t));
    expect(orden.every((x, i) => x >= 0 && (i === 0 || x > orden[i - 1]))).toBe(true);
    expect(html).toContain("iframe.mediadelivery.net");
  });
});
