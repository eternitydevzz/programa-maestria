// Perfil → «Mi nivel y mis certificados» (plan §7.12 y §7.15, maquetas/perfil.html): un certificado por nivel; los que
// tiene, con fecha, «Descargar PDF» y «Verificar»; los que faltan, en gris con lo que piden según su plan.
import type { Perfil } from "@/lib/dal";
import type { MisNiveles } from "@/lib/datos/niveles";
import { coleccion } from "@/lib/niveles/niveles";
import { BarraNivel } from "./BarraNivel";
import { CreditosInsignias } from "./CreditosInsignias";
import { Insignia } from "./Insignia";

export function ColeccionCertificados({ yo, datos }: { yo: Perfil; datos: MisNiveles }) {
  const piezas = coleccion(datos.tabla, datos.certificados, yo.tratamiento === "femenino", yo.plan, yo.zona_horaria);
  return (
    <section className="t glass ancho" id="certificados">
      <span className="mono">Mi nivel y mis certificados</span>
      {datos.nivel && <BarraNivel nivel={datos.nivel} tabla={datos.tabla} femenino={yo.tratamiento === "femenino"} />}
      <div className="certs">
        {piezas.map((p) => (
          <div key={p.clave} className={`cert${p.tiene ? "" : " no"}`}>
            <Insignia clave={p.clave} tam={48} apagada={!p.tiene} />
            <b>{p.nombre}</b>
            {p.tiene && p.codigo ? (
              <>
                <small>{p.fecha}</small>
                <a href={`/api/certificados/${p.codigo}/pdf`}>Descargar PDF</a>
                <a href={`/certificado/${p.codigo}`} target="_blank" rel="noopener">Verificar</a>
              </>
            ) : (
              <small>{p.pide}</small>
            )}
          </div>
        ))}
      </div>
      <CreditosInsignias />
    </section>
  );
}
