import { useEffect, useMemo } from "react";
import "../assets/css/perfil-modal.css"; // base compartida de los modales (kp-)
import "../assets/css/experiencia-compra.css";

/**
 * Pedido confirmado · ventana de éxito con animación y resumen de la compra.
 * Reemplaza la alerta genérica: muestra el código del pedido, los productos y el total.
 *
 * Props: pedido { codigo, items: [{ nombre, cantidad, precio }], total }, alVerPedidos, alCerrar.
 */
const COLORES = ["#E8600C", "#F2A33A", "#2FA56A", "#4C8DF6", "#E5484D", "#9B6BF2"];

function moneda(valor) {
  return new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(Number(valor) || 0);
}

export default function ModalPedidoConfirmado({ pedido, alVerPedidos, alCerrar }) {
  // Confeti con posiciones fijas (no cambia entre renderizados).
  const confeti = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => ({
        izquierda: `${(i * 37) % 100}%`,
        retraso: `${((i * 53) % 40) / 100}s`,
        color: COLORES[i % COLORES.length],
        giro: `${(i * 47) % 360}deg`,
      })),
    []
  );

  useEffect(() => {
    if (!pedido) return undefined;
    const alPresionar = (e) => e.key === "Escape" && alCerrar();
    document.addEventListener("keydown", alPresionar);
    return () => document.removeEventListener("keydown", alPresionar);
  }, [pedido, alCerrar]);

  if (!pedido) return null;

  return (
    <div className="kp-overlay" onMouseDown={(e) => e.target === e.currentTarget && alCerrar()}>
      <div className="kp-modal xc-confirmado" role="dialog" aria-modal="true" aria-labelledby="xc-conf-titulo">
        <div className="xc-confeti" aria-hidden="true">
          {confeti.map((c, i) => (
            <span key={i} style={{ left: c.izquierda, animationDelay: c.retraso, background: c.color, "--giro": c.giro }} />
          ))}
        </div>

        <div className="xc-confirmado__cabecera">
          <svg className="xc-check" viewBox="0 0 52 52" aria-hidden="true">
            <circle className="xc-check__circulo" cx="26" cy="26" r="24" fill="none" />
            <path className="xc-check__marca" fill="none" d="M14 27 l8 8 l16 -17" />
          </svg>
          <h2 id="xc-conf-titulo">¡Compra confirmada!</h2>
          <p>Tu pedido fue registrado y el vendedor lo revisará pronto.</p>
          <span className="xc-confirmado__codigo">Pedido #{pedido.codigo}</span>
        </div>

        <div className="xc-confirmado__cuerpo">
          <ul className="xc-resumen">
            {pedido.items.map((item, i) => (
              <li key={i}>
                <span className="xc-resumen__nombre">{item.nombre}</span>
                <span className="xc-resumen__cant">x{item.cantidad}</span>
                <span className="xc-resumen__precio">{moneda(item.precio * item.cantidad)}</span>
              </li>
            ))}
          </ul>
          <div className="xc-total">
            <span>Total</span>
            <strong>{moneda(pedido.total)}</strong>
          </div>

          <div className="kp-acciones">
            <button type="button" className="kp-btn kp-btn--suave" onClick={alCerrar}>Seguir comprando</button>
            <button type="button" className="kp-btn kp-btn--primario" onClick={alVerPedidos}>Ver mis pedidos</button>
          </div>
        </div>
      </div>
    </div>
  );
}
