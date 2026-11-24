import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import ClienteLayout from "../../components/ClienteLayout";
import { useAuth } from "../../context/AuthContext";
import { db } from "../../api/db";

/**
 * Portal del cliente · Mis Pedidos — conectado a `ordenes_compra`.
 * Carga los pedidos del cliente, se refresca cada 15 s y al volver a la pestaña.
 * Estructura y estilos compartidos con Garantías (ClienteLayout + cliente-portal.css).
 */

const ESTADOS = {
  pendiente: { texto: "Pendiente", tono: "warn", icono: "bi-hourglass-split" },
  confirmada: { texto: "Confirmada", tono: "ok", icono: "bi-check-circle" },
  rechazada: { texto: "Rechazada", tono: "bad", icono: "bi-x-circle" },
};

function formatearPrecio(valor) {
  return new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(
    Number(valor) || 0
  );
}

export default function M_pedidos() {
  const navigate = useNavigate();
  const { perfil, usuario } = useAuth();

  const [pedidos, setPedidos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const cargarPedidos = useCallback(async () => {
    if (!usuario?.id) return;
    // API: GET /ordenes-compra  ->  backend/app/api/v1/ordenes.py
    const { data, error: errorSelect } = await db
      .from("ordenes_compra")
      .select("*")
      .eq("cliente_id", usuario.id)
      .order("fecha", { ascending: false, nullsFirst: true });

    if (errorSelect) setError(errorSelect.message);
    else {
      setError("");
      setPedidos(data ?? []);
    }
    setCargando(false);
  }, [usuario?.id]);

  useEffect(() => {
    if (!usuario?.id) return undefined;
    cargarPedidos();

    const refrescar = () => {
      if (document.visibilityState === "visible") cargarPedidos();
    };
    const temporizador = setInterval(refrescar, 15000);
    document.addEventListener("visibilitychange", refrescar);

    return () => {
      clearInterval(temporizador);
      document.removeEventListener("visibilitychange", refrescar);
    };
  }, [usuario?.id, cargarPedidos]);

  const nombreEnvio = perfil?.nombre ? `${perfil.nombre} ${perfil.apellido || ""}`.trim() : usuario?.email;
  const zona = [perfil?.barrio, perfil?.localidad].filter(Boolean).join(", ");

  return (
    <ClienteLayout activo="pedidos">
      <div className="cp-toolbar">
        <h1 className="cp-title">
          <i className="bi bi-box-seam-fill"></i>Mis pedidos
        </h1>
      </div>

      {error && <div className="alert alert-danger">No se pudieron cargar tus pedidos: {error}</div>}

      {cargando ? (
        <p className="cp-empty">Cargando tus pedidos…</p>
      ) : pedidos.length === 0 ? (
        <div className="cp-empty">
          <i className="bi bi-inbox"></i>
          Aún no has realizado ningún pedido.
          <div className="mt-3">
            <button type="button" className="cp-btn cp-btn--primary" onClick={() => navigate("/")}>
              <i class="boton" className="bi bi-shop"></i>Ir a la tienda
            </button>
          </div>
        </div>
      ) : (
        <div className="cp-lista">
          {pedidos.map((pedido) => {
            const est = ESTADOS[pedido.estado] || ESTADOS.pendiente;
            return (
              <article key={pedido.id} className={`cp-card cp-tone--${est.tono}`}>
                <div className="cp-card__head">
                  <h2 className="cp-card__title">
                    <i className="bi bi-bag-check"></i>
                    Pedido #{pedido.codigo} · {pedido.fecha ? new Date(pedido.fecha).toLocaleDateString("es-CO") : "—"}
                  </h2>
                  <span className="cp-pill">
                    <i className={`bi ${est.icono}`}></i>
                    {est.texto}
                  </span>
                </div>

                <div className="cp-card__body">
                  <p className="cp-meta">
                    <i className="bi bi-person"></i>Enviar a {pedido.cliente_nombre || nombreEnvio}
                    {perfil?.direccion && (<><br /><i className="bi bi-house"></i>{perfil.direccion}</>)}
                    {zona && (<><br /><i className="bi bi-geo-alt"></i>{zona}</>)}
                    {perfil?.telefono && (<><br /><i className="bi bi-telephone"></i>{perfil.telefono}</>)}
                  </p>

                  <div className="cp-item">
                    <div>
                      <h6>{pedido.producto_nombre}</h6>
                      <p className="cp-item__precio">
                        {pedido.precio_unitario != null ? formatearPrecio(pedido.precio_unitario) : "—"}
                      </p>
                    </div>
                    <span className="cp-qty">x{pedido.cantidad}</span>
                  </div>

                  {pedido.observacion && (
                    <p className="cp-nota">
                      <i className="bi bi-chat-left-text me-1"></i>Nota del vendedor: {pedido.observacion}
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </ClienteLayout>
  );
}
