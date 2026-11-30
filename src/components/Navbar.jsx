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
    localStorage.setItem(CLAVE_TEMA, tema);
  }, [tema]);

  const alternarTema = () => {
    setTema((actual) => (actual === "dark" ? "light" : "dark"));
  };

  return (
    <header>
      <button
        type="button"
        className="nombreUsuario"
        title="Mi perfil"
        onClick={() => setPerfilAbierto(true)}
        style={{ background: "none", border: 0, cursor: "pointer", font: "inherit" }}
      >
        <i className="bi bi-person-circle"></i>
        <span className="d-none d-md-inline text-white fw-bold">{nombreMostrado}</span>
      </button>

      <Link to="/jefe/panel">
        <img src={logo} alt="Logo Kronos" className="logo-header" />
      </Link>

      <button
        className="btn-theme-toggle"
        id="btnToggleTheme"
        type="button"
        title="Cambiar Tema"
        onClick={alternarTema}
      >
        <i className={`bi ${tema === "dark" ? "bi-sun-fill" : "bi-moon-fill"}`} id="iconTheme"></i>
      </button>

      <div className="cerrarSesion">
        <button type="button" id="btnSalir" title="Cerrar Sesión" onClick={cerrarSesion}>
          <i className="bi bi-box-arrow-right"></i>
        </button>
      </div>
      <ModalPerfil abierto={perfilAbierto} alCerrar={() => setPerfilAbierto(false)} />
    </header>
  );
}

export default Navbar;
