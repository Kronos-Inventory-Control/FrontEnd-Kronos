/**
 * Mi proveedor · busca la ficha de proveedor de quien tiene la sesión abierta.
 */
import { useEffect, useState } from "react";
import { db } from "../api/db";
import { useAuth } from "../context/AuthContext";

export function useMiProveedor() {
  const { usuario } = useAuth();
  const [proveedor, setProveedor] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let activo = true;

    async function cargar() {
      if (!usuario) {
        setProveedor(null);
        setCargando(false);
        return;
      }
      setCargando(true);
      setError(null);
      try {
        // API: GET /proveedores  ->  backend/app/api/v1/proveedores.py
        const { data, error: errorConsulta } = await db
          .from("proveedores")
          .select("*")
          .eq("perfil_id", usuario.id)
          .maybeSingle();
        if (errorConsulta) throw errorConsulta;
        if (!activo) return;
        if (!data) {
          setProveedor(null);
          setError(
            "Tu cuenta todavía no está vinculada a una ficha de proveedor. Pide al administrador que asocie tu usuario en el panel de Proveedores."
          );
        } else {
          setProveedor(data);
        }
      } catch (err) {
        if (!activo) return;
        console.error("No se pudo cargar la ficha de proveedor:", err.message);
        setError(err.message);
      } finally {
        if (activo) setCargando(false);
      }
    }

    cargar();
    return () => {
      activo = false;
    };
  }, [usuario]);

  return { proveedor, cargando, error };
}
