import { apiFetch } from "./client";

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
 *   productos           /productos
 *   categorias          /categorias
 *   movimientos         /movimientos
 *   proveedores         /proveedores
 *   ordenes_compra      /ordenes-compra
 *   garantias           /garantias
 *   reportes_generados  /reportes
 */
const RECURSOS = {
  productos: "/productos",
  categorias: "/categorias",
  movimientos: "/movimientos",
  proveedores: "/proveedores",
  ordenes_compra: "/ordenes-compra",
  garantias: "/garantias",
  reportes_generados: "/reportes",
};

function aError(err) {
  const estado = err?.status;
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
      const base = RECURSOS[this.tabla];
      if (!base) throw new Error(`La tabla "${this.tabla}" no tiene endpoint en el backend.`);

      let filas;
      if (this.operacion === "select") {
        const parametros = new URLSearchParams();
        Object.entries(this.filtros).forEach(([columna, valor]) => parametros.set(columna, String(valor)));
        if (this.orden) {
          parametros.set("orden", this.orden.columna);
          parametros.set("asc", String(this.orden.ascending));
        }
        const texto = parametros.toString();
        filas = await apiFetch(texto ? `${base}?${texto}` : base);
      } else if (this.operacion === "insert") {
        const lista = Array.isArray(this.cuerpo) ? this.cuerpo : [this.cuerpo];
        filas = await apiFetch(base, { metodo: "POST", cuerpo: { filas: lista } });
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
          const respuesta = await apiFetch(`${base}/${encodeURIComponent(id)}`, {
            metodo: this.operacion === "update" ? "PATCH" : "DELETE",
            cuerpo: this.operacion === "update" ? this.cuerpo : undefined,
          });
          filas.push(...(respuesta || []));
        }
      }

      filas = filas || [];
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
      if (nombre === "eliminar_categoria") {
        const data = await apiFetch("/categorias/eliminar", {
          metodo: "POST",
          cuerpo: {
            categoria_id: argumentos.p_categoria_id,
            producto_ids: argumentos.p_producto_ids || [],
          },
        });
        return { data, error: null };
      }
      throw new Error(`La operación "${nombre}" no existe en el backend.`);
    } catch (err) {
      return { data: null, error: aError(err) };
    }
  }
};
