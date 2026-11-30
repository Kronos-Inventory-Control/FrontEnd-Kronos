import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import { apiDescargar } from "../api/client";
import "../assets/css/perfil-modal.css"; // base compartida de los modales (kp-)
import "../assets/css/informe-modal.css";

/**
 * Informe de abastecimiento · Modal del panel del jefe.
 * Muestra los materiales en alerta (stock bajo o agotado) y descarga el informe en PDF o Excel,
 * generado por el backend con los datos del momento (GET /reportes/abastecimiento).
 *
 * Props: abierto, alCerrar, alertas (productos en alerta con su estado calculado).
 */
const FORMATOS = [
  { clave: "pdf", titulo: "PDF", detalle: "Listo para imprimir o compartir", icono: "bi-filetype-pdf", tono: "pdf", extension: "pdf" },
  { clave: "excel", titulo: "Excel", detalle: "Editable, con filtros y totales", icono: "bi-filetype-xlsx", tono: "xls", extension: "xlsx" },
];

export default function ModalInformeAbastecimiento({ abierto, alCerrar, alertas = [] }) {
  const [formato, setFormato] = useState("pdf");
  const [descargando, setDescargando] = useState(false);

  useEffect(() => {
    if (!abierto) return undefined;
    const alPresionar = (e) => e.key === "Escape" && !descargando && alCerrar();
    document.addEventListener("keydown", alPresionar);
    const previo = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", alPresionar);
      document.body.style.overflow = previo;
    };
  }, [abierto, alCerrar, descargando]);

  if (!abierto) return null;

  const agotados = alertas.filter((a) => a.clase === "agotado").length;
  const bajos = alertas.length - agotados;

  const descargar = async () => {
    setDescargando(true);
    try {
      const elegido = FORMATOS.find((f) => f.clave === formato);
      // API: GET /reportes/abastecimiento  ->  backend/app/api/v1/reportes.py (genera el archivo en tiempo real)
      const nombre = await apiDescargar(`/reportes/abastecimiento?formato=${formato}`, {
        nombreRespaldo: `informe_abastecimiento.${elegido.extension}`,
      });
      await Swal.fire({
        icon: "success",
        title: "Informe descargado",
        text: nombre,
        confirmButtonColor: "#E8600C",
        timer: 2600,
        timerProgressBar: true,
      });
      alCerrar();
    } catch (error) {
      Swal.fire({ icon: "error", title: "No se pudo generar el informe", text: error.message, confirmButtonColor: "#E8600C" });
    } finally {
      setDescargando(false);
    }
  };

  return (
    <div className="kp-overlay" onMouseDown={(e) => e.target === e.currentTarget && !descargando && alCerrar()}>
      <div className="kp-modal ki-modal" role="dialog" aria-modal="true" aria-labelledby="ki-titulo">
        <header className="kp-header">
          <div className="kp-avatar ki-icono" aria-hidden="true"><i className="bi bi-clipboard2-data"></i></div>
          <div className="kp-header__texto">
            <h2 id="ki-titulo">Informe de abastecimiento</h2>
            <p>Materiales con stock bajo o agotado, con datos del momento</p>
          </div>
          <button type="button" className="kp-cerrar" onClick={alCerrar} aria-label="Cerrar" disabled={descargando}>
            <i className="bi bi-x-lg"></i>
          </button>
        </header>

        <div className="kp-cuerpo ki-cuerpo">
          <div className="ki-resumen">
            <div className="ki-kpi"><strong>{alertas.length}</strong><span>En alerta</span></div>
            <div className="ki-kpi ki-kpi--rojo"><strong>{agotados}</strong><span>Agotados</span></div>
            <div className="ki-kpi ki-kpi--ambar"><strong>{bajos}</strong><span>Stock bajo</span></div>
          </div>

          <h3 className="kp-seccion"><i className="bi bi-list-ul"></i> Vista previa</h3>
          {alertas.length === 0 ? (
            <div className="ki-vacio">
              <i className="bi bi-check2-circle"></i>
              <strong>Todo el inventario está por encima del mínimo</strong>
              <span>Cuando algún material llegue a su nivel mínimo podrás generar el informe.</span>
            </div>
          ) : (
            <div className="ki-tabla-wrap">
              <table className="ki-tabla">
                <thead>
                  <tr><th>Material</th><th className="ki-num">Stock</th><th className="ki-num ki-oculta-movil">Mínimo</th><th>Estado</th></tr>
                </thead>
                <tbody>
                  {alertas.map((a) => (
                    <tr key={a.id}>
                      <td>{a.nombre}</td>
                      <td className="ki-num">{a.stock_actual}</td>
                      <td className="ki-num ki-oculta-movil">{a.umbral_minimo}</td>
                      <td>
                        <span className={`ki-chip ${a.clase === "agotado" ? "ki-chip--rojo" : "ki-chip--ambar"}`}>
                          {a.clase === "agotado" ? "Agotado" : "Stock bajo"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <h3 className="kp-seccion"><i className="bi bi-download"></i> Formato de descarga</h3>
          <div className="ki-formatos" role="radiogroup" aria-label="Formato de descarga">
            {FORMATOS.map((f) => (
              <button
                key={f.clave}
                type="button"
                role="radio"
                aria-checked={formato === f.clave}
                className={`ki-formato ki-formato--${f.tono}${formato === f.clave ? " ki-formato--activo" : ""}`}
                onClick={() => setFormato(f.clave)}
              >
                <i className={`bi ${f.icono}`}></i>
                <strong>{f.titulo}</strong>
                <small>{f.detalle}</small>
                {formato === f.clave && <i className="bi bi-check-circle-fill ki-formato__marca"></i>}
              </button>
            ))}
          </div>

          <div className="kp-acciones">
            <button type="button" className="kp-btn kp-btn--suave" onClick={alCerrar} disabled={descargando}>Cancelar</button>
            <button type="button" className="kp-btn kp-btn--primario" onClick={descargar} disabled={descargando || alertas.length === 0}>
              {descargando ? "Generando…" : <><i className="bi bi-download me-2"></i>Descargar informe</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
