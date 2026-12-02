/**
 * Encabezado del proveedor · nombre (abre Mi perfil), tema claro/oscuro y cerrar sesión.
 */
import { useEffect, useState } from "react";
import logo from "../assets/img/logo.png";
import { useAuth } from "../context/AuthContext";
import useCerrarSesion from "../hooks/useCerrarSesion";
import ModalPerfil from "./ModalPerfil";

const CLAVE_TEMA = "kronos-theme";

export default function Proveedorheader() {
  const { usuario, perfil } = useAuth();
  const handleLogout = useCerrarSesion();
  const [perfilAbierto, setPerfilAbierto] = useState(false);
  const nombreMostrado = perfil?.nombre || usuario?.email || "Proveedor";

  const [tema, setTema] = useState(() => localStorage.getItem(CLAVE_TEMA) || "dark");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", tema);
    document.documentElement.setAttribute("data-bs-theme", tema);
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
        <span>{nombreMostrado}</span>
      </button>

      <div className="d-flex align-items-center gap-2">
        <img src={logo} alt="Kronos Inventory Control" className="logo-header" />
        <button
          type="button"
          className="btn-theme-toggle ms-2"
          onClick={alternarTema}
          title="Cambiar tema claro/oscuro"
        >
          <i className={`bi ${tema === "dark" ? "bi-sun-fill" : "bi-moon-fill"}`}></i>
        </button>
      </div>

      <div className="cerrarSesion">
        <a href="#logout" title="Cerrar sesión" onClick={handleLogout} id="btnSalir">
          <i className="bi bi-box-arrow-right"></i>
        </a>
      </div>
      <ModalPerfil abierto={perfilAbierto} alCerrar={() => setPerfilAbierto(false)} />
    </header>
  );
}
