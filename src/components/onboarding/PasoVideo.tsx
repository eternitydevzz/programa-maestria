// Paso «Bienvenida» (mejora 5, 1 dic): el vídeo de 1:11 de la página de GHL, ahora servido desde Bunny (firma de 5 min).
// Textos de la página de GHL guardada (onboarding2.html), con la marca «Código Maestria».
import { Icon } from "@/components/Icon";
import { marcarVideoVisto } from "@/lib/acciones/onboarding";

const EN_ESTE_VIDEO = ["Por qué hoy es tu primer día", "Dónde vas a entrar", "Qué hay dentro del programa", "Qué hacer esta semana"];

export function PasoVideo({ url }: { url: string | null }) {
  return (
    <form className="antes-form" action={marcarVideoVisto}>
      <p className="antes-intro">
        <b>Inscripción confirmada. Ya estás dentro de Código Maestria.</b> Gracias por confiar en nosotros y dar el paso. Antes de nada, mira
        este vídeo: te explico dónde vas a entrar, qué hay dentro y qué tienes que hacer hoy.
      </p>
      <div className="antes-video">
        {url
          ? <iframe src={url} title="Vídeo de bienvenida" allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture" allowFullScreen />
          : <p role="alert">No hemos podido cargar el vídeo ahora mismo. Puedes seguir y verlo más tarde.</p>}
      </div>
      <h2 className="antes-subtitulo">En este vídeo</h2>
      <ol className="antes-lista">
        {EN_ESTE_VIDEO.map((t, i) => <li key={t}><b>{String(i + 1).padStart(2, "0")}</b> {t}</li>)}
      </ol>
      <button type="submit" className="btn">Ya lo he visto <Icon nombre="derecha" /></button>
    </form>
  );
}
