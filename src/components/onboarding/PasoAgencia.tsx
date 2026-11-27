// Paso 3 de «Antes de empezar»: le cuenta lo de su agencia. tuagencia.codigomaestria.com todavía no está alojada
// (Jose, 27 nov), así que dice «muy pronto» y no hay botón a una web que no existe.
import { Icon } from "@/components/Icon";
import { terminarOnboarding } from "@/lib/acciones/onboarding";

export function PasoAgencia() {
  return (
    <form className="antes-form" action={terminarOnboarding}>
      <div className="antes-agencia">
        <span className="antes-agencia-icono" aria-hidden="true"><Icon nombre="herramienta" /></span>
        <p>Muy pronto tendrás <b>tuagencia.codigomaestria.com</b>: tu plataforma para crear tu agencia en 2 clics. Te avisaremos cuando esté lista.</p>
      </div>
      <button type="submit" className="btn">Entrar a la academia <Icon nombre="derecha" /></button>
    </form>
  );
}
