import { useCallback, useEffect, useRef, useState } from "react";
import { db } from "../api/db";

/** Cada cuántos milisegundos se refrescan los datos mientras la pestaña está visible. */
const INTERVALO_REFRESCO_MS = 15000;

/**
 * Hook genérico de lectura para una tabla del backend (GET /api/v1/...).
 *
 * Carga los datos al montar y los mantiene al día: se recargan cada 15 s
 * mientras la pestaña está visible y al volver a ella. (Antes se usaba
 * Supabase Realtime; ahora el backend es una API REST, así que se consulta
 * periódicamente.)
 *
 * @param {string} tabla - nombre lógico de la tabla (productos, movimientos,
 *        proveedores, ordenes_compra, garantias, reportes_generados, categorias).
 * @param {object} [opciones]
 * @param {string} [opciones.orderBy] - columna por la que ordenar.
 * @param {boolean} [opciones.ascending=false] - orden ascendente/descendente.
 * @param {string} [opciones.filtroColumna] - columna para filtrar (ej. "proveedor_id").
 * @param {string|number} [opciones.filtroValor] - valor del filtro. Mientras sea
 *        null/undefined el hook no consulta nada.
 *
 * @returns {{ datos: any[], cargando: boolean, error: string|null,
 *            recargar: () => Promise<void>, setDatos: Function }}
 */
export function useRealtimeTable(tabla, opciones = {}) {
  const { orderBy, ascending = false, filtroColumna, filtroValor } = opciones;
  const [datos, setDatos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const primeraCarga = useRef(true);

  const filtroPendiente = Boolean(filtroColumna) && (filtroValor === null || filtroValor === undefined);

  const recargar = useCallback(async () => {
    if (filtroPendiente) {
      setDatos([]);
      setCargando(false);
      return;
    }
    // Solo la primera carga muestra "cargando"; las siguientes son silenciosas.
    if (primeraCarga.current) setCargando(true);
    let consulta = db.from(tabla).select("*");
    if (filtroColumna) consulta = consulta.eq(filtroColumna, filtroValor);
    if (orderBy) consulta = consulta.order(orderBy, { ascending });
    const { data, error: errorConsulta } = await consulta;

    if (errorConsulta) {
      console.error(`Error cargando "${tabla}":`, errorConsulta.message);
      setError(errorConsulta.message);
    } else {
      setError(null);
      setDatos(data || []);
    }
    primeraCarga.current = false;
    setCargando(false);
  }, [tabla, orderBy, ascending, filtroColumna, filtroValor, filtroPendiente]);

  useEffect(() => {
    primeraCarga.current = true;
    recargar();
    if (filtroPendiente) return undefined;

    const refrescar = () => {
      if (document.visibilityState === "visible") recargar();
    };
    const temporizador = setInterval(refrescar, INTERVALO_REFRESCO_MS);
    document.addEventListener("visibilitychange", refrescar);

    return () => {
      clearInterval(temporizador);
      document.removeEventListener("visibilitychange", refrescar);
    };
  }, [recargar, filtroPendiente]);

  return { datos, cargando, error, recargar, setDatos };
}

/** Envuelve una operación de escritura con try/catch, para no repetir el
 *  mismo bloque en cada botón "Guardar" / "Eliminar". */
export async function ejecutarOperacion(operacionAsync, { onExito, onError } = {}) {
  try {
    const resultado = await operacionAsync();
    if (onExito) onExito(resultado);
    return resultado;
  } catch (error) {
    console.error(error);
    if (onError) onError(error);
    else throw error;
  }
}
