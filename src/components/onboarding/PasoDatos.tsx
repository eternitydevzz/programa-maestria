"use client";
// Final del paso «Tus respuestas»: lo justo para el contrato (Jose: «poner lo justo») y el DNI o pasaporte (5b). Lo abre
// PasoPreguntas y guarda las 10 respuestas a la vez. El completo elige Grupal o VIP.
// onSubmit y no <form action>: así un error no borra lo escrito (React 19 vacía el formulario al terminar la acción).
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore, useTransition, type FormEvent } from "react";
import { Icon } from "@/components/Icon";
import { guardarDatos } from "@/lib/acciones/onboarding";
import type { FilaOnboardingCompleta } from "@/lib/onboarding/estado";
import type { Resultado } from "@/lib/validacion";

type Props = { datos: FilaOnboardingCompleta | null; nombre: string; whatsapp: string | null; eligePrograma: boolean; respuestas: string; volver: () => void };

// Hasta que React no se engancha (hidratación) el botón no funciona: si no, el navegador enviaría el formulario por su
// cuenta y los datos personales irían en la URL (pasó en la prueba del 27 nov). method="post" lo evita de todas formas.
const nada = () => () => {};
export const useListo = () => useSyncExternalStore(nada, () => true, () => false);

export function PasoDatos({ datos, nombre, whatsapp, eligePrograma, respuestas, volver }: Props) {
  const [r, setR] = useState<Resultado | null>(null);
  const [empresa, setEmpresa] = useState(datos?.compra_como === "empresa");
  const [enviando, empezar] = useTransition();
  const router = useRouter();
  const listo = useListo();

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    empezar(async () => {
      const res = await guardarDatos(null, form);
      setR(res);
      if (res.ok) router.refresh();
    });
  }

  return (
    <form className="antes-form" method="post" onSubmit={enviar}>
      <input type="hidden" name="respuestas" value={respuestas} />
      <p className="antes-intro">¡Gracias! Ahora tus datos para preparar tu contrato. Solo te lo pedimos una vez.</p>
      <label><span>Nombre completo</span><input name="nombre_completo" required minLength={3} maxLength={120} defaultValue={datos?.nombre_completo ?? nombre} autoComplete="name" /></label>
      <label><span>WhatsApp</span><input name="whatsapp" required maxLength={30} defaultValue={datos?.whatsapp ?? whatsapp ?? ""} autoComplete="tel" inputMode="tel" placeholder="+1 555 000 0000" /></label>
      <div className="antes-fila">
        <label><span>País</span><input name="pais" required maxLength={60} defaultValue={datos?.pais ?? ""} autoComplete="country-name" /></label>
        <label><span>Ciudad</span><input name="ciudad" required maxLength={80} defaultValue={datos?.ciudad ?? ""} autoComplete="address-level2" /></label>
      </div>
      <label><span>DNI o pasaporte</span><input name="dni" required minLength={3} maxLength={40} defaultValue={datos?.dni ?? ""} autoComplete="off" /></label>
      <label><span>Dirección</span><input name="direccion" required maxLength={160} defaultValue={datos?.direccion ?? ""} autoComplete="street-address" /></label>
      <div className="antes-fila">
        <label><span>Estado o provincia <i>(opcional)</i></span><input name="region" maxLength={80} defaultValue={datos?.region ?? ""} autoComplete="address-level1" /></label>
        <label><span>Código postal <i>(opcional)</i></span><input name="codigo_postal" maxLength={20} defaultValue={datos?.codigo_postal ?? ""} autoComplete="postal-code" /></label>
      </div>

      <fieldset className="antes-opciones">
        <legend>¿Compras como persona o como empresa?</legend>
        <label><input type="radio" name="compra_como" value="persona" defaultChecked={!empresa} onChange={() => setEmpresa(false)} /> Como persona</label>
        <label><input type="radio" name="compra_como" value="empresa" defaultChecked={empresa} onChange={() => setEmpresa(true)} /> Como empresa</label>
      </fieldset>
      {empresa && (
        <div className="antes-fila">
          <label><span>Nombre de la empresa</span><input name="empresa_nombre" required maxLength={120} defaultValue={datos?.empresa_nombre ?? ""} autoComplete="organization" /></label>
          <label><span>Tu cargo</span><input name="empresa_cargo" maxLength={80} defaultValue={datos?.empresa_cargo ?? ""} autoComplete="organization-title" /></label>
        </div>
      )}

      {eligePrograma && (
        <>
          <fieldset className="antes-opciones">
            <legend>¿Qué programa contrataste?</legend>
            <label><input type="radio" name="programa" value="grupal" required defaultChecked={datos?.programa === "grupal"} /> Grupal</label>
            <label><input type="radio" name="programa" value="vip" defaultChecked={datos?.programa === "vip"} /> VIP (con 24 llamadas individuales)</label>
          </fieldset>
          <fieldset className="antes-opciones">
            <legend>¿Cómo lo pagas?</legend>
            <label><input type="radio" name="forma_pago" value="unico" defaultChecked={datos?.forma_pago !== "plazos"} /> En un solo pago</label>
            <label><input type="radio" name="forma_pago" value="plazos" defaultChecked={datos?.forma_pago === "plazos"} /> A plazos</label>
          </fieldset>
        </>
      )}

      <label className="antes-casilla"><input type="checkbox" name="mayor_edad" required defaultChecked={datos?.mayor_edad} /> Soy mayor de 18 años</label>
      <p className="login-error" role="alert" aria-live="polite">{r && !r.ok ? r.error.mensaje : ""}</p>
      <div className="antes-botones">
        <button type="button" className="btn-sec" onClick={volver}>Atrás</button>
        <button type="submit" className="btn" disabled={enviando || !listo}>{enviando ? "Guardando…" : "Siguiente"} {!enviando && <Icon nombre="derecha" />}</button>
      </div>
    </form>
  );
}
