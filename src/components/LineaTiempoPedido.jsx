import "../assets/css/experiencia-compra.css";

/**
 * Línea de tiempo del pedido · muestra en qué punto va: recibido, revisión del vendedor y resultado.
 * Estados que maneja el backend: pendiente, confirmada y rechazada.
 *
 * Props: estado ("pendiente" | "confirmada" | "rechazada"), fecha (ISO) del pedido.
 */
export default function LineaTiempoPedido({ estado = "pendiente", fecha }) {
  const rechazada = estado === "rechazada";
  const confirmada = estado === "confirmada";
  const dia = fecha ? new Date(fecha).toLocaleDateString("es-CO", { day: "numeric", month: "short" }) : null;

  const pasos = [
    { clave: "recibido", icono: "bi-bag-check", titulo: "Pedido recibido", detalle: dia, tono: "hecho" },
    {
      clave: "revision",
      icono: "bi-hourglass-split",
      titulo: "Revisión del vendedor",
      detalle: estado === "pendiente" ? "En proceso" : "Revisado",
      tono: estado === "pendiente" ? "actual" : "hecho",
    },
    {
      clave: "resultado",
      icono: rechazada ? "bi-x-lg" : "bi-check-lg",
      titulo: rechazada ? "Rechazado" : "Confirmado",
      detalle: rechazada ? "No se pudo atender" : confirmada ? "¡Listo!" : "Pendiente",
      tono: rechazada ? "rechazado" : confirmada ? "hecho" : "espera",
    },
  ];

  return (
    <ol className="xc xc-tiempo" aria-label="Seguimiento del pedido">
      {pasos.map((paso) => (
        <li key={paso.clave} className={`xc-tiempo__paso xc-tiempo__paso--${paso.tono}`}>
          <span className="xc-tiempo__nodo">
            <i className={`bi ${paso.icono}`}></i>
          </span>
          <span className="xc-tiempo__texto">
            <strong>{paso.titulo}</strong>
            {paso.detalle && <small>{paso.detalle}</small>}
          </span>
        </li>
      ))}
    </ol>
  );
}
