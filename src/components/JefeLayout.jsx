/**
 * Estructura del panel del jefe · barra superior, menú lateral y contenido de cada pantalla.
 */
import { Outlet } from "react-router-dom";
import Navbar from "./Navbar";
import Sidebar from "./sidebar";
import "../assets/css/panel-base.css";
import "../assets/css/kronos-global.css";

function JefeLayout() {
  return (
    <div className="contenedor">
      <Navbar />
      <Sidebar />
      <main>
        <Outlet />
      </main>
    </div>
  );
}

export default JefeLayout;
