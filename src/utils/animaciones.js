/**
 * Animaciones de la tienda · utilidades sin dependencias.
 * Respetan «reducir movimiento» del sistema: si la persona lo tiene activado, no se anima nada.
 */

export function reducirMovimiento() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Hace «volar» una copia del producto desde su tarjeta hasta el icono del carrito.
 * Llama a `alTerminar` cuando la copia llega (o enseguida si no hay animación), para que el
 * contador del carrito rebote justo cuando aterriza el producto.
 *
 * @param {object} opciones
 * @param {Element} opciones.origen  - elemento desde el que sale (imagen de la tarjeta).
 * @param {Element} [opciones.destino] - icono del carrito (por defecto #btnCarrito).
 * @param {string}  [opciones.imagen] - URL de la imagen del producto.
 * @param {Function} [opciones.alTerminar] - se ejecuta una sola vez al llegar.
 */
export function volarAlCarrito({ origen, destino, imagen, alTerminar }) {
  let terminado = false;
  const terminar = () => {
    if (!terminado) {
      terminado = true;
      alTerminar?.();
    }
  };

  const meta = destino || document.getElementById("btnCarrito");
  if (!origen || !meta || reducirMovimiento() || !origen.animate) {
    terminar();
    return;
  }

  const a = origen.getBoundingClientRect();
  const b = meta.getBoundingClientRect();
  const tamano = 64;

  const volador = document.createElement("div");
  volador.className = "xc-volador";
  volador.setAttribute("aria-hidden", "true");
  volador.style.left = `${a.left + a.width / 2 - tamano / 2}px`;
  volador.style.top = `${a.top + a.height / 2 - tamano / 2}px`;
  volador.style.width = `${tamano}px`;
  volador.style.height = `${tamano}px`;
  if (imagen) volador.style.backgroundImage = `url("${imagen}")`;
  else volador.textContent = "📦";
  document.body.appendChild(volador);

  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);

  const limpiar = () => {
    volador.remove();
    terminar();
  };
  const animacion = volador.animate(
    [
      { transform: "translate(0, 0) scale(1)", opacity: 1, offset: 0 },
      { transform: `translate(${dx * 0.55}px, ${dy * 0.55 - 70}px) scale(0.7)`, opacity: 0.95, offset: 0.55 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.18)`, opacity: 0.35, offset: 1 },
    ],
    { duration: 650, easing: "cubic-bezier(0.45, 0.05, 0.55, 0.95)" }
  );
  animacion.onfinish = limpiar;
  animacion.oncancel = limpiar;
  setTimeout(limpiar, 1200); // red de seguridad
}
