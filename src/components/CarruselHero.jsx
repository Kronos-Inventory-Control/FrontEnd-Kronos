import { useCallback, useRef, useState } from "react";

/**
 * Carrusel destacado del hero · tipo "coverflow": la tarjeta activa al centro y las vecinas asomando a los lados.
 * - Avanza solo (barra de progreso en el punto activo) y se pausa al pasar el mouse o enfocar.
 * - Flechas, puntos, teclado (← →), arrastre/swipe en táctil y clic en las tarjetas laterales.
 *
 * Props: productos [{ id, nombre, categoria, spec, precio, precioAntes, stock, etiqueta, imagen }],
 *        onAgregar(producto, elementoOrigen), agregadoId, cargando, onVerCatalogo(), duracion (ms por slide).
 */
const IconIzq = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
);
const IconDer = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
);
const IconFlecha = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);
const IconCarrito = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="9" cy="20" r="1.4" /><circle cx="18" cy="20" r="1.4" /><path d="M2 3h3l2.7 12.4a1 1 0 0 0 1 .8h8.9a1 1 0 0 0 1-.8L20 7H6" /></svg>
);

const moneda = (v) => `$${Number(v || 0).toLocaleString("es-CO")}`;

export default function CarruselHero({
  productos = [],
  onAgregar,
  agregadoId,
  cargando = false,
  onVerCatalogo,
  duracion = 5500,
}) {
  const [indice, setIndice] = useState(0);
  const [pausado, setPausado] = useState(false);
  const arrastre = useRef({ x: 0, activo: false, movido: false });
  const total = productos.length;

  const ir = useCallback(
    (i) => total && setIndice(((i % total) + total) % total),
    [total]
  );
  const siguiente = useCallback(() => ir(indice + 1), [ir, indice]);
  const anterior = useCallback(() => ir(indice - 1), [ir, indice]);

  if (cargando && total === 0) {
    return (
      <div className="cv cv--cargando" aria-busy="true" aria-label="Cargando productos">
        <div className="cv__escenario">
          <div className="cv-tarjeta cv-tarjeta--esqueleto">
            <div className="cv-esq cv-esq--img" />
            <div className="cv-esq cv-esq--l1" />
            <div className="cv-esq cv-esq--l2" />
            <div className="cv-esq cv-esq--l3" />
          </div>
        </div>
      </div>
    );
  }

  if (total === 0) {
    return (
      <div className="cv cv--vacio">
        <p className="cv__kicker"><span className="cv__vivo" /> Catálogo Kronos</p>
        <p className="cv__vacio-texto">Estamos actualizando el inventario. Vuelve en unos minutos.</p>
      </div>
    );
  }

  // Posición relativa de cada slide respecto al activo, envuelta para que el carrusel sea infinito.
  const offsetDe = (i) => {
    let d = i - indice;
    const mitad = total / 2;
    if (d > mitad) d -= total;
    if (d < -mitad) d += total;
    return d;
  };

  const alPresionar = (e) => {
    arrastre.current = { x: e.clientX, activo: true, movido: false };
  };
  const alSoltar = (e) => {
    const a = arrastre.current;
    if (!a.activo) return;
    const dx = e.clientX - a.x;
    a.activo = false;
    if (Math.abs(dx) > 45) {
      a.movido = true;
      dx < 0 ? siguiente() : anterior();
    }
  };
  const alTeclado = (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); siguiente(); }
    if (e.key === "ArrowLeft") { e.preventDefault(); anterior(); }
  };

  return (
    <div
      className="cv"
      role="region"
      aria-roledescription="carrusel"
      aria-label="Productos destacados"
      tabIndex={0}
      onKeyDown={alTeclado}
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      onFocus={() => setPausado(true)}
      onBlur={() => setPausado(false)}
    >
      <header className="cv__cabecera">
        <p className="cv__kicker"><span className="cv__vivo" /> Disponibles ahora</p>
        <span className="cv__contador" aria-live="polite">
          <b>{String(indice + 1).padStart(2, "0")}</b> / {String(total).padStart(2, "0")}
        </span>
      </header>

      <div
        className="cv__escenario"
        onPointerDown={alPresionar}
        onPointerUp={alSoltar}
        onPointerCancel={() => (arrastre.current.activo = false)}
      >
        {productos.map((p, i) => {
          const d = offsetDe(i);
          const activo = d === 0;
          const visible = Math.abs(d) <= 1;
          const agotado = p.stock <= 0;
          const poco = !agotado && p.stock <= 5;
          const descuento =
            p.precioAntes && p.precioAntes > p.precio
              ? Math.round((1 - p.precio / p.precioAntes) * 100)
              : null;

          return (
            <article
              key={p.id}
              className={`cv-tarjeta ${activo ? "cv-tarjeta--activa" : ""}`}
              style={{ "--d": d, "--abs": Math.abs(d) }}
              data-visible={visible}
              aria-hidden={!activo}
              aria-roledescription="diapositiva"
              aria-label={`${i + 1} de ${total}`}
              onClick={() => {
                if (arrastre.current.movido) { arrastre.current.movido = false; return; }
                if (!activo) ir(i);
              }}
            >
              <div className="cv-tarjeta__visual">
                {p.etiqueta && (
                  <span className={`cv-chip ${agotado ? "cv-chip--agotado" : ""}`}>{p.etiqueta}</span>
                )}
                {descuento && <span className="cv-chip cv-chip--desc">−{descuento}%</span>}
                {p.imagen ? (
                  <img src={p.imagen} alt={activo ? p.nombre : ""} loading="lazy" draggable="false" />
                ) : (
                  <span className="cv-tarjeta__sin-img" aria-hidden="true">📦</span>
                )}
              </div>

              <div className="cv-tarjeta__cuerpo">
                <span className="cv-tarjeta__cat">{p.categoria}</span>
                <h3 className="cv-tarjeta__nombre">{p.nombre}</h3>
                <p className="cv-tarjeta__spec">{p.spec}</p>

                <div className="cv-tarjeta__pie">
                  <div className="cv-tarjeta__precio">
                    <strong>{moneda(p.precio)}</strong>
                    {p.precioAntes && <s>{moneda(p.precioAntes)}</s>}
                    <small className={poco ? "cv-stock cv-stock--poco" : "cv-stock"}>
                      {agotado ? "Sin stock" : poco ? `¡Quedan ${p.stock}!` : `${p.stock} en stock`}
                    </small>
                  </div>
                  <button
                    type="button"
                    className={`cv-btn ${agregadoId === p.id ? "cv-btn--ok" : ""}`}
                    disabled={agotado || !activo}
                    tabIndex={activo ? 0 : -1}
                    onClick={(e) => {
                      e.stopPropagation();
                      onAgregar?.(p, e.currentTarget.closest(".cv-tarjeta")?.querySelector(".cv-tarjeta__visual"));
                    }}
                  >
                    {agotado ? "Agotado" : agregadoId === p.id ? "✓ Listo" : <><IconCarrito /> Agregar</>}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <footer className="cv__controles">
        <button type="button" className="cv__flecha" aria-label="Producto anterior" onClick={anterior}>
          <IconIzq />
        </button>

        <div className="cv__puntos" role="tablist" aria-label="Elegir producto">
          {productos.map((p, i) => (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={i === indice}
              aria-label={p.nombre}
              className={`cv__punto ${i === indice ? "cv__punto--activo" : ""}`}
              onClick={() => ir(i)}
            >
              {i === indice && total > 1 && (
                <span
                  key={`${indice}-${total}`}
                  className="cv__progreso"
                  style={{ animationDuration: `${duracion}ms`, animationPlayState: pausado ? "paused" : "running" }}
                  onAnimationEnd={siguiente}
                />
              )}
            </button>
          ))}
        </div>

        <button type="button" className="cv__flecha" aria-label="Producto siguiente" onClick={siguiente}>
          <IconDer />
        </button>
      </footer>

      <button type="button" className="cv__ver-todo" onClick={onVerCatalogo}>
        Ver todo el catálogo <IconFlecha />
      </button>
    </div>
  );
}
