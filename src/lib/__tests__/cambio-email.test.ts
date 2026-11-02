// Perfil → cambiar el email (Cristian, 1 nov): lo que escribe el alumno antes de pedir el enlace al email nuevo.
// Que el email cambie en perfiles al confirmar y se quite email_rebota se prueba en rls_seguridad.sql (es SQL).
import { describe, expect, it } from "vitest";
import { emailNuevo } from "../validacion";

describe("email nuevo del perfil", () => {
  it("acepta un email distinto, sin espacios y en minúsculas", () => {
    expect(emailNuevo("ana@ejemplo.com").safeParse(" Ana.Nueva@Ejemplo.com ").data).toBe("ana.nueva@ejemplo.com");
  });
  it("rechaza vacío o mal escrito", () => {
    expect(emailNuevo("ana@ejemplo.com").safeParse("").success).toBe(false);
    expect(emailNuevo("ana@ejemplo.com").safeParse("ana@").success).toBe(false);
  });
  it("rechaza el mismo email que ya tiene, aunque cambien mayúsculas o espacios", () => {
    const r = emailNuevo("ana@ejemplo.com").safeParse(" ANA@ejemplo.com");
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.message).toBe("Ese ya es tu email.");
  });
});
