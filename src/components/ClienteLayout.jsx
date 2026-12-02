import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import logoImg from "../assets/img/logo.png";
import useCerrarSesion from "../hooks/useCerrarSesion";
import ModalPerfil from "./ModalPerfil";
import "../assets/css/cliente-portal.css";

/**
 * Estructura común del portal del cliente (barra superior, menú lateral
 * y panel de contenido). La usan "Mis pedidos" y "Garantías", así ambas
 * vistas se ven y se comportan igual y los estilos viven en un solo CSS
 * (cliente-portal.css).
 *
 * Uso:
 *   <ClienteLayout activo="pedidos">...contenido...</ClienteLayout>
 *   activo: "pedidos" | "garantias"
 */
const MENU = [
  { clave: "tienda", texto: "Categorías", icono: "bi-tag-fill", ruta: "/" },
  { clave: "pedidos", texto: "Mis pedidos", icono: "bi-box-seam-fill", ruta: "/cliente/pedidos" },
  { clave: "garantias", texto: "Garantías", icono: "bi-shield-fill-check", ruta: "/cliente/garantias" },
];

export default function ClienteLayout({ activo, children }) {
  const navigate = useNavigate();
  const cerrarSesion = useCerrarSesion();
  const [perfilAbierto, setPerfilAbierto] = useState(false);
  const [tema, setTema] = useState(() => {
    try {
      return localStorage.getItem("kronos-theme") || "dark";
    } catch {
      return "dark";
    }
  });

  // El tema se aplica al abrir la página (antes solo lo hacía la tienda).
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", tema);
    document.documentElement.setAttribute("data-bs-theme", tema);
    try {
      localStorage.setItem("kronos-theme", tema);
    } catch {
      /* sin almacenamiento: el tema dura solo esta visita */
    }
  }, [tema]);

  return (
    <div className="cp-root">
      <div className="cp-topbar">
        <div className="cp-topbar__in">
          <span><i className="bi bi-truck"></i>Envíos a toda Bogotá · Retiro en Usme el mismo día</span>
          <span><i className="bi bi-telephone"></i>(601) 745 20 18</span>
        </div>
      </div>

      <div className="cp-nav">
        <div className="cp-nav__in">
          <Link to="/" className="cp-brand" aria-label="Ir a la tienda">
            <img src={logoImg} alt="Kronos" />
          </Link>

          <div className="cp-nav__acciones">
            <button
              type="button"
              className="cp-icon-btn"
              title="Cambiar tema"
              aria-label="Cambiar entre modo claro y oscuro"
              onClick={() => setTema((t) => (t === "dark" ? "light" : "dark"))}
            >
              <i className={`bi ${tema === "dark" ? "bi-moon" : "bi-sun"}`}></i>
            </button>
            <button
              type="button"
              className="cp-icon-btn"
              title="Mi perfil"
              aria-label="Abrir mi perfil"
              onClick={() => setPerfilAbierto(true)}
            >
              <i className="bi bi-person-gear"></i>
            </button>
            <button type="button" className="cp-icon-btn" title="Volver a la tienda" onClick={() => navigate("/")}>
              <i className="bi bi-shop"></i>
            </button>
            <button type="button" className="cp-icon-btn" title="Cerrar sesión" onClick={cerrarSesion}>
              <i className="bi bi-box-arrow-right"></i>
            </button>
          </div>
        </div>
      </div>

      <div className="cp-layout">
        <nav className="cp-side" aria-label="Menú del cliente">
          <div className="cp-side__menu">
            {MENU.map((op) => (
              <button
                key={op.clave}
                type="button"
                className={`cp-side__btn ${activo === op.clave ? "is-active" : ""}`}
                onClick={() => activo !== op.clave && navigate(op.ruta)}
              >
                <i className={`bi ${op.icono}`}></i>
                {op.texto}
              </button>
            ))}
          </div>

          <div className="cp-info">
            <strong>Información</strong>
            <a href="#">Política de privacidad</a>
            <a href="#">Términos y condiciones</a>
            <a href="#">Contáctenos</a>
          </div>
        </nav>

        <div className="cp-panel">{children}</div>
      </div>

      <ModalPerfil abierto={perfilAbierto} alCerrar={() => setPerfilAbierto(false)} />
    </div>
  );
}
