/**
 * Categorías · lee las categorías del backend y las entrega listas para formularios y filtros.
 */
import { useMemo } from "react";
import { useRealtimeTable } from "./useRealtimeTable";

const SIN_CATEGORIA = "Sin categoría";

export function useCategorias() {
  const { datos, cargando, error } = useRealtimeTable("categorias", {
    orderBy: "nombre",
    ascending: true,
  });

  // "Sin categoría" es automática: no se ofrece como opción al registrar
  const categorias = useMemo(
    () => datos.filter((c) => c.nombre && c.nombre !== SIN_CATEGORIA),
    [datos]
  );

  return { categorias, cargando, error };
}