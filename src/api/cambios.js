/**
 * Avisos de cambio de datos · hace que las pantallas se actualicen solas después de crear, editar
 * o eliminar algo, sin recargar la página.
 *
 * Cuando una operación termina bien (db.js, subida de imágenes o informes), se avisa qué tablas
 * cambiaron; los hooks que muestran esas tablas (useRealtimeTable) vuelven a pedir sus datos al
 * instante. Algunas operaciones tocan más de una tabla: por ejemplo, una compra cambia el stock.
 */

// Qué otras tablas se ven afectadas cuando cambia cada una.
const RELACIONADAS = {
  productos: ["productos", "materiales"],
  materiales: ["materiales", "productos"],
  categorias: ["categorias", "materiales", "productos"],
  movimientos: ["movimientos", "materiales", "productos"],
  ordenes_compra: ["ordenes_compra", "materiales", "productos", "movimientos"],
  proveedores: ["proveedores"],
  garantias: ["garantias"],
  reportes_generados: ["reportes_generados"],
};

// Primer tramo de una ruta del backend -> tabla lógica.
const TABLA_DE_RUTA = {
  productos: "productos",
  materiales: "materiales",
  inventario: "movimientos", // entradas y salidas
  pedidos: "ordenes_compra",
  historial: "ordenes_compra",
  categorias: "categorias",
  movimientos: "movimientos",
  proveedores: "proveedores",
  "ordenes-compra": "ordenes_compra",
  garantias: "garantias",
  reportes: "reportes_generados",
};

const oyentes = new Set();

/** Avisa que cambió una tabla (y las que dependen de ella). */
export function notificarCambio(tabla) {
  const afectadas = RELACIONADAS[tabla] || [tabla];
  oyentes.forEach((funcion) => funcion(afectadas));
}

/** Para rutas del backend, p. ej. "/productos/5/imagen" -> notifica "productos". */
export function notificarCambioDeRuta(ruta) {
  const tabla = TABLA_DE_RUTA[(ruta || "").split("?")[0].split("/")[1]];
  if (tabla) notificarCambio(tabla);
}

/** Suscribe una función que recibe la lista de tablas afectadas. Devuelve cómo cancelar. */
export function suscribirCambios(funcion) {
  oyentes.add(funcion);
  return () => oyentes.delete(funcion);
}
