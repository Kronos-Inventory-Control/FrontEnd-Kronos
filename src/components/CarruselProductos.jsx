import { useCallback, useEffect, useRef, useState } from "react";
import "../assets/css/experiencia-compra.css";

/**
 * Carrusel de productos · fila horizontal con flechas y contador; se desplaza sin bajar la página.
 * La barra con el contador y las flechas se queda pegada bajo el encabezado al hacer scroll.
 *
 * Props: productos [{ id, nombre, categoria, spec, precio, precioAntes, stock, etiqueta, imagen }],
 *        onAgregar(producto, elementoOrigen) (el origen sirve para animar el vuelo al carrito),
 *        agregadoId (id del último producto agregado, para mostrar «✓ Agregado»),
 *        cargando (muestra tarjetas «esqueleto» mientras llega el catálogo),
 *        titulo (opcional: nombre de la categoría; se muestra sobre el contador).
 */
export default function CarruselProductos({ productos = [], onAgregar, agregadoId, cargando = false, titulo }) {
  const pistaRef = useRef(null);
  const [bordes, setBordes] = useState({ inicio: true, fin: true });

  const actualizarBordes = useCallback(() => {
    const pista = pistaRef.current;
    if (!pista) return;
    const max = pista.scrollWidth - pista.clientWidth;
    setBordes({ inicio: pista.scrollLeft <= 4, fin: pista.scrollLeft >= max - 4 });
  }, []);

  useEffect(() => {
    actualizarBordes();
    window.addEventListener("resize", actualizarBordes);
    return () => window.removeEventListener("resize", actualizarBordes);
  }, [productos, actualizarBordes]);

  const desplazar = (direccion) => {
    const pista = pistaRef.current;
    if (pista) pista.scrollBy({ left: direccion * pista.clientWidth * 0.85, behavior: "smooth" });
  };

  if (cargando && productos.length === 0) {
    return (
      <div className="xc-skeleton-pista" aria-busy="true" aria-label="Cargando productos">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="xc-skeleton-tarjeta">
            <div className="xc-skeleton xc-skeleton--imagen"></div>
            <div className="xc-skeleton xc-skeleton--linea xc-skeleton--corta"></div>
            <div className="xc-skeleton xc-skeleton--linea"></div>
            <div className="xc-skeleton xc-skeleton--linea xc-skeleton--media"></div>
            <div className="xc-skeleton xc-skeleton--boton"></div>
          </div>
        ))}
      </div>
    );
  }

  if (productos.length === 0) return null;

  return (
    <div className="carrusel-productos">
      <div className="carrusel-productos__barra">
        <div className="carrusel-productos__titulos">
          {titulo && <h3 className="carrusel-productos__categoria">{titulo}</h3>}
          <span className="carrusel-productos__contador">
            {productos.length} {productos.length === 1 ? "producto" : "productos"}
          </span>
        </div>
        <div className="carrusel-productos__controles">
          <button
            type="button"
            className="carrusel-productos__flecha"
            aria-label="Productos anteriores"
            onClick={() => desplazar(-1)}
            disabled={bordes.inicio}
          >
            <i className="bi bi-chevron-left"></i>
          </button>
          <button
            type="button"
            className="carrusel-productos__flecha"
            aria-label="Productos siguientes"
            onClick={() => desplazar(1)}
            disabled={bordes.fin}
          >
            <i className="bi bi-chevron-right"></i>
          </button>
        </div>
      </div>

      <div
        className="carrusel-productos__pista"
        id={titulo ? undefined : "grillaProductos"}
        ref={pistaRef}
        onScroll={actualizarBordes}
        tabIndex={0}
        aria-label={titulo ? `Productos de ${titulo}` : "Carrusel de productos"}
      >
        {productos.map((p) => (
          <article key={p.id} className="tarjeta-producto">
            <div className="tarjeta-producto__visual">
              {p.etiqueta && <span className="tarjeta-producto__etiqueta">{p.etiqueta}</span>}
              {p.imagen ? (
                <img src={p.imagen} alt={p.nombre} loading="lazy" />
              ) : (
                <span aria-hidden="true" style={{ fontSize: "3rem" }}>📦</span>
              )}
            </div>
            <div className="tarjeta-producto__cuerpo">
              <span className="tarjeta-producto__categoria">{p.categoria}</span>
              <h3 className="tarjeta-producto__nombre">{p.nombre}</h3>
              <p className="tarjeta-producto__spec">{p.spec}</p>
              <div className="tarjeta-producto__precio-fila">
                <span className="tarjeta-producto__precio">$ {p.precio.toLocaleString("es-CO")}</span>
                {p.precioAntes && (
                  <span className="tarjeta-producto__precio-antes">$ {p.precioAntes.toLocaleString("es-CO")}</span>
                )}
              </div>
              <button
                type="button"
                className={`tarjeta-producto__btn ${agregadoId === p.id ? "tarjeta-producto__btn--agregado" : ""}`}
                onClick={(e) =>
                  onAgregar?.(p, e.currentTarget.closest(".tarjeta-producto")?.querySelector(".tarjeta-producto__visual"))
                }
                disabled={p.stock <= 0}
              >
                {p.stock <= 0 ? "Agotado" : agregadoId === p.id ? "✓ Agregado" : "🛒 Agregar"}
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
