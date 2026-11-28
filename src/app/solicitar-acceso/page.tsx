import type { Metadata } from "next";
import { CajaAcceso } from "@/components/acceso/Caja";
import { FormSolicitar } from "@/components/acceso/Formularios";

export const metadata: Metadata = { title: "Solicitar acceso" };

export default function PaginaSolicitar() {
  return (
    <CajaAcceso titulo="Solicita tu acceso" texto="Te enviamos un código para comprobar tu email." pestanas="solicitar">
      <FormSolicitar />
    </CajaAcceso>
  );
}
