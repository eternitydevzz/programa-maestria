// Panel → Ajustes (plan §8.8): planes y pagos, puntos, directos y popup de subir de plan, con sus valores actuales. Solo admin.
import { exigirRol } from "@/lib/dal";
import { leerAjustesPanel } from "@/lib/datos/ajustes-panel";
import { AjustesDirectos, AjustesPlanes, AjustesPopup, AjustesPuntos } from "./AjustesPanelForm";

export async function AjustesPanel() {
  await exigirRol("admin");
  const a = await leerAjustesPanel();
  return (
    <>
      <AjustesPlanes precios={a.precios} duracion={a.duracion} />
      <AjustesPuntos inicial={a.puntos} />
      <AjustesDirectos inicial={a.directos} />
      <AjustesPopup inicial={a.popup} />
    </>
  );
}
