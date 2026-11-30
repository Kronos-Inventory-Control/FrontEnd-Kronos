import "../assets/css/selector-imagen.css";

/**
 * Evidencia de garantía · muestra la foto que el cliente subió a Cloudinary (si hay una).
 * Al hacer clic se abre en tamaño completo en otra pestaña.
 */
export default function EvidenciaGarantia({ garantia }) {
  if (!garantia?.evidencia_url) return null;
  return (
    <a className="eg" href={garantia.evidencia_url} target="_blank" rel="noopener noreferrer" title="Abrir en tamaño completo">
      <img className="eg__img" src={garantia.evidencia_url} alt="Foto de evidencia de la garantía" loading="lazy" />
      <span className="eg__pie"><i className="bi bi-arrows-fullscreen"></i> Ver foto completa</span>
    </a>
  );
}
