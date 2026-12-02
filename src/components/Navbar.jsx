/**
 * Barra superior del jefe · nombre (abre Mi perfil), tema claro/oscuro y cerrar sesión.
 */
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import logo from "../assets/img/logo.png";
import { useAuth } from "../context/AuthContext";
import useCerrarSesion from "../hooks/useCerrarSesion";
import ModalPerfil from "./ModalPerfil";

const CLAVE_TEMA = "kronos-theme";

function Navbar({ nombreUsuario }) {
  const { usuario, perfil } = useAuth();
  const cerrarSesion = useCerrarSesion();
  const [perfilAbierto, setPerfilAbierto] = useState(false);
  const nombreMostrado = nombreUsuario || perfil?.nombre || usuario?.email || "Administrador";
  const [tema, setTema] = useState(
    () => localStorage.getItem(CLAVE_TEMA) || "dark"
  );

  // Aplica el tema al <html> cada vez que cambia, igual que hacía
  // el script inline de <head> + tema-global.js en el HTML original.
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", tema);
    document.documentElement.setAttribute("data-bs-theme", tema);
    localStorage.setItem(CLAVE_TEMA, tema);
  }, [tema]);

  const alternarTema = () => {
    setTema((actual) => (actual === "dark" ? "light" : "dark"));
  };

  return (
    <header className="panel-header">
      <button
        type="button"
        className="nombreUsuario"
        title="Mi perfil"
        onClick={() => setPerfilAbierto(true)}
        style={{ background: "none", border: 0, cursor: "pointer", font: "inherit" }}
      >
        <span className="panel-header__avatar" aria-hidden="true"><i className="bi bi-person-circle"></i></span>
        <span className="d-none d-md-flex panel-header__user-copy" style={{ textAlign: "left" }}>
          <small>Centro de control</small>
          <strong>{nombreMostrado}</strong>
        </span>
      </button>

      <Link to="/jefe/panel" className="panel-header__brand" aria-label="Kronos, panel de control">
        <img src={logo} alt="Logo Kronos" className="logo-header" />
        <span className="d-none d-lg-flex">
          <b>Kronos</b>
          <small>Control de inventario</small>
        </span>
      </Link>

      <div className="panel-header__actions">
        <button
          className="btn-theme-toggle"
          id="btnToggleTheme"
          type="button"
          title="Cambiar tema"
          aria-label="Cambiar entre modo claro y oscuro"
          onClick={alternarTema}
        >
          <i className={`bi ${tema === "dark" ? "bi-sun-fill" : "bi-moon-fill"}`} id="iconTheme"></i>
        </button>

        <Link to="/" className="panel-header__store" title="Ver tienda">
          <i className="bi bi-shop"></i><span className="d-none d-xl-inline">Ver tienda</span>
        </Link>

        <div className="cerrarSesion">
          <button type="button" id="btnSalir" title="Cerrar sesión" onClick={cerrarSesion}>
            <span className="d-none d-xl-inline">Cerrar sesión</span><i className="bi bi-box-arrow-right"></i>
          </button>
        </div>
      </div>
      <ModalPerfil abierto={perfilAbierto} alCerrar={() => setPerfilAbierto(false)} />
    </header>
  );
}

export default Navbar;
