import { apiFetch } from "./client";
import { notificarCambio } from "./cambios";

/**
 * Acceso a los datos del negocio a través del backend FastAPI (MySQL).
 *
 * Mantiene la forma de consulta que ya usaban las pantallas:
 *
 *   const { data, error } = await db.from("productos").select("*").order("nombre");
 *   await db.from("productos").update({ stock_actual: 3 }).eq("id", 5);
 *
 * pero cada llamada se convierte en una petición HTTP a un endpoint real
 * (GET/POST/PATCH/DELETE /api/v1/...). Siempre devuelve { data, error }, así
 * que las pantallas no necesitan try/catch alrededor de cada consulta.
 *
 * Tabla       -> endpoint
 *   productos           /productos                (catálogo público de la tienda, solo lectura)
 *   materiales          /materiales               (inventario del personal: leer, editar, eliminar)
 *   categorias          /categorias               (crear con POST, desactivar con PATCH /categorias/{id}/activo)
 *   movimientos         /movimientos              (historial; las entradas y salidas se registran en inventarioApi.js)
 *   proveedores         /proveedores              (crear en POST /proveedores/registrar)
 *   ordenes_compra      /ordenes-compra           (cambiar estado en PATCH /ordenes-compra/{id}/estado)
 *   garantias           /garantias                (no se eliminan: PATCH /garantias/{id}/activo)
 *   reportes_generados  /reportes
 *
 * Las entradas, salidas, el umbral y la compra del carrito están en inventarioApi.js.
 */
const RECURSOS = {
  productos: { base: "/productos" },
  materiales: { base: "/materiales" },
  categorias: { base: "/categorias", insertUnico: true },
  movimientos: { base: "/movimientos" },
  proveedores: { base: "/proveedores", insertRuta: "/proveedores/registrar", insertUnico: true },
  // Las órdenes se crean con { items } (la plantilla) y su estado se cambia en /estado.
  ordenes_compra: { base: "/ordenes-compra", insertClave: "items", updateSufijo: "/estado" },
  garantias: { base: "/garantias" },
  reportes_generados: { base: "/reportes", insertUnico: true },
};

/** El backend devuelve un objeto (crear/editar), una lista o nada (204): siempre se entrega una lista. */
function comoLista(respuesta, respaldo = []) {
  if (Array.isArray(respuesta)) return respuesta;
  if (respuesta && typeof respuesta === "object") return [respuesta];
  return respaldo;
}

function aError(err) {
  const estado = err?.estado ?? err?.status; // ApiError guarda el código HTTP en «estado»
  return {
    message: err?.message || "Error desconocido.",
    // 409 = dato duplicado o en uso (las pantallas lo tratan como "23505").
    code: estado === 409 ? "23505" : estado ? String(estado) : "network",
    status: estado,
  };
}

class Consulta {
  constructor(tabla) {
    this.tabla = tabla;
    this.operacion = "select";
    this.filtros = {};
    this.lista = null; // { columna, valores } del .in()
    this.orden = null;
    this.cuerpo = null;
    this.modo = "lista";
  }

  select() {
    return this; // el backend siempre devuelve las filas resultantes
  }
  insert(filas) {
    this.operacion = "insert";
    this.cuerpo = filas;
    return this;
  }
  update(cambios) {
    this.operacion = "update";
    this.cuerpo = cambios;
    return this;
  }
  delete() {
    this.operacion = "delete";
    return this;
  }
  eq(columna, valor) {
    this.filtros[columna] = valor;
    return this;
  }
  in(columna, valores) {
    this.lista = { columna, valores };
    return this;
  }
  order(columna, { ascending = true } = {}) {
    this.orden = { columna, ascending };
    return this;
  }
  single() {
    this.modo = "single";
    return this;
  }
  maybeSingle() {
    this.modo = "maybe";
    return this;
  }

  // Permite usar `await db.from(...)...` directamente.
  then(alExito, alError) {
    return this._ejecutar().then(alExito, alError);
  }

  async _ejecutar() {
    try {
      const recurso = RECURSOS[this.tabla];
      if (!recurso) throw new Error(`La tabla "${this.tabla}" no tiene endpoint en el backend.`);
      const base = recurso.base;

      let filas;
      if (this.operacion === "select") {
        const parametros = new URLSearchParams();
        Object.entries(this.filtros).forEach(([columna, valor]) => parametros.set(columna, String(valor)));
        if (this.orden) {
          parametros.set("orden", this.orden.columna);
          parametros.set("asc", String(this.orden.ascending));
        }
        const texto = parametros.toString();
        filas = comoLista(await apiFetch(texto ? `${base}?${texto}` : base));
      } else if (this.operacion === "insert") {
        const lista = Array.isArray(this.cuerpo) ? this.cuerpo : [this.cuerpo];
        const ruta = recurso.insertRuta || base;
        if (recurso.insertUnico) {
          // Estos endpoints crean un registro por petición.
          filas = [];
          for (const fila of lista) {
            filas.push(...comoLista(await apiFetch(ruta, { metodo: "POST", cuerpo: fila })));
          }
        } else {
          filas = comoLista(
            await apiFetch(ruta, { metodo: "POST", cuerpo: { [recurso.insertClave || "filas"]: lista } })
          );
        }
      } else {
        // update / delete: se aplican fila por fila usando el id.
        const ids =
          this.filtros.id !== undefined
            ? [this.filtros.id]
            : this.lista?.columna === "id"
              ? this.lista.valores
              : null;
        if (!ids) throw new Error("update/delete requieren .eq('id', ...) o .in('id', [...]).");
        filas = [];
        for (const id of ids) {
          const actualiza = this.operacion === "update";
          const respuesta = await apiFetch(
            `${base}/${encodeURIComponent(id)}${actualiza ? recurso.updateSufijo || "" : ""}`,
            { metodo: actualiza ? "PATCH" : "DELETE", cuerpo: actualiza ? this.cuerpo : undefined }
          );
          // DELETE responde 204 (sin cuerpo): se devuelve el id borrado.
          filas.push(...comoLista(respuesta, actualiza ? [] : [{ id }]));
        }
      }

      filas = filas || [];
      // Una escritura exitosa avisa a las pantallas para que se actualicen solas.
      if (this.operacion !== "select") notificarCambio(this.tabla);
      if (this.modo === "single") {
        if (filas.length === 0) throw new Error("No se encontró el registro.");
        return { data: filas[0], error: null };
      }
      if (this.modo === "maybe") return { data: filas[0] ?? null, error: null };
      return { data: filas, error: null };
    } catch (err) {
      return { data: null, error: aError(err) };
    }
  }
}

export const db = {
  from: (tabla) => new Consulta(tabla),

  /** Operaciones que el backend ejecuta de forma atómica en una sola transacción. */
  async rpc(nombre, argumentos = {}) {
    try {
      if (nombre === "desactivar_categoria") {
        // PATCH /categorias/{id}/activo: la categoría no se elimina, se desactiva; sus materiales
        // pasan a «Sin categoría» en la misma transacción.
        const id = argumentos.p_categoria_id;
        if (id !== null && id !== undefined && id !== "") {
          await apiFetch(`/categorias/${encodeURIComponent(id)}/activo`, {
            metodo: "PATCH",
            cuerpo: { activo: false },
          });
        }
        notificarCambio("categorias");
        return { data: (argumentos.p_producto_ids || []).length, error: null };
      }
      if (nombre === "desactivar_garantia") {
        // PATCH /garantias/{id}/activo: la garantía no se elimina, se desactiva.
        await apiFetch(`/garantias/${encodeURIComponent(argumentos.p_garantia_id)}/activo`, {
          metodo: "PATCH",
          cuerpo: { activo: false },
        });
        notificarCambio("garantias");
        return { data: true, error: null };
      }
      throw new Error(`La operación "${nombre}" no existe en el backend.`);
    } catch (err) {
      return { data: null, error: aError(err) };
    }
  }
};
