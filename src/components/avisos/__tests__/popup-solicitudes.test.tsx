// Mejora 7 (1 dic): la tarjeta B del popup de solicitudes, pintada a HTML en el servidor.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => undefined }) }));
vi.mock("next/link", () => ({ default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a> }));
vi.mock("@/lib/acciones/panel", () => ({ aprobarSolicitudes: vi.fn(), rechazarSolicitud: vi.fn() }));
vi.mock("@/components/ui/Modal", () => ({ Modal: ({ children }: { children: React.ReactNode }) => <div role="dialog">{children}</div> }));
import { PopupSolicitudes } from "../AvisosAdminModal";

const s = (n: number, o: object = {}) => ({ id: `id-${n}`, nombre: `Persona ${n} Prueba`, email: `p${n}@test.dev`, whatsapp: "+34 600 000 000",
  creado_en: "2026-12-01T10:00:00Z", email_verificado_en: "2026-12-01T10:05:00Z", ...o });

describe("popup de solicitudes (B, una a una)", () => {
  const html = renderToStaticMarkup(<PopupSolicitudes solicitudes={[s(1), s(2, { whatsapp: null }), s(3)]} onCerrar={() => undefined} />);
  it("enseña la primera de 3 con sus datos", () => {
    expect(html).toContain("Solicitud 1 de 3");
    expect(html).toContain("Persona 1 Prueba");
    expect(html).toContain("p1@test.dev");
    expect(html).toContain("WhatsApp +34 600 000 000");
    expect(html).toContain("Email verificado");
    expect(html).not.toContain("Persona 2 Prueba");
  });
  it("sin plan elegido, «Aceptar» está bloqueado (D3)", () => {
    expect(html).toMatch(/<option value="" disabled="" selected="">Elige el plan<\/option>/);
    expect(html).toMatch(/<button type="button" class="ps-btn" disabled="">Aceptar y enviar el acceso<\/button>/);
  });
  it("«Rechazar», «Ver todas en el panel» y «Más tarde»", () => {
    expect(html).toContain(">Rechazar</button>");
    expect(html).toContain('href="/admin/solicitudes"');
    expect(html).toContain(">Más tarde</button>");
  });
});
