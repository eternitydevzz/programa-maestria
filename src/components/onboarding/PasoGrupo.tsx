// Paso «Comunidad» (mejora 5, 1 dic): el único sitio de la app con el enlace del grupo de WhatsApp, y solo después de
// firmar (5b). Textos de la página de GHL guardada (onboarding2.html), con la marca «Código Maestria». El Club no tiene
// llamadas en vivo: a él no se le nombran.
import { Icon } from "@/components/Icon";
import { marcarGrupoVisto } from "@/lib/acciones/onboarding";

export function PasoGrupo({ url, club }: { url: string | null; club: boolean }) {
  return (
    <form className="antes-form" action={marcarGrupoVisto}>
      <div className="antes-agencia">
        <span className="antes-agencia-icono" aria-hidden="true"><Icon nombre="comunidad" /></span>
        <p>
          <b>Únete a la comunidad · WhatsApp.</b> Grupo de WhatsApp «Comunidad Código Maestria». Aquí{club ? "" : " te avisamos de las llamadas en vivo,"} resuelves
          dudas y conectas con otros alumnos.
        </p>
      </div>
      {url
        ? <a className="btn-sec antes-descarga" href={url} target="_blank" rel="noopener noreferrer">Entrar a la comunidad</a>
        : <p className="antes-nota" role="alert">El enlace del grupo no está disponible ahora mismo. Escríbenos a info@eternity.llc y te lo enviamos.</p>}
      <button type="submit" className="btn">Siguiente <Icon nombre="derecha" /></button>
    </form>
  );
}
