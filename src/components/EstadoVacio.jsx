import "../assets/css/experiencia-compra.css";

/**
 * Estado vacío · mensaje amable con un icono ilustrado y, si se quiere, un botón de acción.
 * Se usa cuando no hay productos, pedidos o artículos en el carrito.
 *
 * Props: icono (clase de Bootstrap Icons), titulo, texto, accionTexto, onAccion, compacto.
 */
export default function EstadoVacio({ icono = "bi-inbox", titulo, texto, accionTexto, onAccion, compacto = false }) {
  return (
    <div className={`xc xc-vacio${compacto ? " xc-vacio--compacto" : ""}`} role="status">
      <div className="xc-vacio__ilustracion" aria-hidden="true">
        <span className="xc-vacio__punto xc-vacio__punto--a"></span>
        <span className="xc-vacio__punto xc-vacio__punto--b"></span>
        <span className="xc-vacio__punto xc-vacio__punto--c"></span>
        <i className={`bi ${icono}`}></i>
      </div>
      <h3 className="xc-vacio__titulo">{titulo}</h3>
      {texto && <p className="xc-vacio__texto">{texto}</p>}
      {accionTexto && onAccion && (
        <button type="button" className="xc-boton" onClick={onAccion}>
          {accionTexto}
        </button>
      )}
    </div>
  );
}
