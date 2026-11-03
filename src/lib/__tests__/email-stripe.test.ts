// Cambiar el email también en el cliente de Stripe (Cristian, 3 nov)
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const estado = { clave: "sk_test_x" as string | undefined, cliente: "cus_123" as string | null, falla: false };
const actualizar = vi.fn(async () => { if (estado.falla) throw new Error("Stripe caído"); return {}; });
vi.mock("@/lib/entorno", () => ({ entorno: () => ({ STRIPE_SECRET_KEY: estado.clave }) }));
vi.mock("@/lib/supabase/admin", () => ({
  clienteAdmin: () => ({ from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { stripe_customer_id: estado.cliente } }) }) }) }) }),
}));
vi.mock("stripe", () => ({ default: class { customers = { update: actualizar }; } }));

const { emailAStripe } = await import("../stripe/cliente");

describe("emailAStripe", () => {
  beforeEach(() => { estado.clave = "sk_test_x"; estado.cliente = "cus_123"; estado.falla = false; actualizar.mockClear(); });
  it("con cliente de Stripe, le pone el email nuevo", async () => {
    expect(await emailAStripe("p1", "nuevo@ejemplo.com")).toBe("actualizado");
    expect(actualizar).toHaveBeenCalledWith("cus_123", { email: "nuevo@ejemplo.com" });
  });
  it("sin cliente o sin clave de Stripe, no llama a Stripe", async () => {
    estado.cliente = null;
    expect(await emailAStripe("p1", "a@b.com")).toBe("sin_cliente");
    estado.cliente = "cus_123"; estado.clave = undefined;
    expect(await emailAStripe("p1", "a@b.com")).toBe("sin_cliente");
    expect(actualizar).not.toHaveBeenCalled();
  });
  it("si Stripe falla, devuelve «error» sin lanzar", async () => {
    estado.falla = true;
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await emailAStripe("p1", "a@b.com")).toBe("error");
  });
});
