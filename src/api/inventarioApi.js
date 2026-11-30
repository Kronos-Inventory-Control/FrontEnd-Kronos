import { apiFetch } from "./client";
import { notificarCambio } from "./cambios";

/**
 * Operaciones de inventario y de compra que tienen su propio endpoint
 * (no encajan en el estilo db.from(...)):
 *
 *   POST  /movimientos/entradas  registrarEntradaApi   suma stock o da de alta el material
 *   POST  /movimientos/salidas   registrarSalidaApi    descuenta stock
 *   PATCH /materiales/{id}/umbral  cambiarUmbralApi    umbral mínimo de alerta
 *   PATCH /materiales/{id}/activo  cambiarActivoMaterialApi    activar o desactivar un material
 *   PATCH /proveedores/{id}/activo cambiarActivoProveedorApi   activar o desactivar un proveedor
 *   POST  /pedidos               confirmarCompraApi    compra del carrito (cliente)
 *
 * Cada una avisa a las pantallas (cambios.js) para que se actualicen solas.
 */

/** Entrada: si el material existe se suma; si es nuevo exige precio, ubicación y categoría. */
export async function registrarEntradaApi(datos) {
  const respuesta = await apiFetch("/movimientos/entradas", { metodo: "POST", cuerpo: datos });
  notificarCambio("movimientos"); // movimientos + materiales + productos
  return respuesta;
}

/** Salida: el backend responde 409 si la cantidad supera el stock. */
export async function registrarSalidaApi(datos) {
  const respuesta = await apiFetch("/movimientos/salidas", { metodo: "POST", cuerpo: datos });
  notificarCambio("movimientos");
  return respuesta;
}

export async function cambiarUmbralApi(idMaterial, umbral) {
  const respuesta = await apiFetch(`/materiales/${encodeURIComponent(idMaterial)}/umbral`, {
    metodo: "PATCH",
    cuerpo: { umbral },
  });
  notificarCambio("materiales");
  return respuesta;
}

/** Los materiales y los proveedores no se eliminan: se desactivan (y se pueden volver a activar). */
export async function cambiarActivoMaterialApi(idMaterial, activo) {
  const respuesta = await apiFetch(`/materiales/${encodeURIComponent(idMaterial)}/activo`, {
    metodo: "PATCH",
    cuerpo: { activo },
  });
  notificarCambio("materiales");
  return respuesta;
}

export async function cambiarActivoProveedorApi(idProveedor, activo) {
  const respuesta = await apiFetch(`/proveedores/${encodeURIComponent(idProveedor)}/activo`, {
    metodo: "PATCH",
    cuerpo: { activo },
  });
  notificarCambio("proveedores");
  return respuesta;
}

/**
 * Confirma la compra. El CARRITO vive en el navegador (M_index.jsx, estado `carrito`);
 * aquí solo se envía al pagar: items = [{ idProducto, cantidad }]. El precio y el
 * código del pedido los pone el servidor. Devuelve un pedido por cada producto.
 */
export async function confirmarCompraApi(items) {
  const respuesta = await apiFetch("/pedidos", { metodo: "POST", cuerpo: { items } });
  notificarCambio("ordenes_compra"); // ordenes + materiales + movimientos
  return respuesta;
}
