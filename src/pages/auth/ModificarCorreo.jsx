import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import logoImg from "../../assets/img/logo.png";
import { cambiarCorreoApi, confirmarCorreoApi } from "../../api/authApi";
import { useAuth } from "../../context/AuthContext";
import "../../assets/css/M_index.css";
import "../../assets/css/recuperacion.css";

/**
 * Recuperación de cuenta · cambiar el correo asociado.
 *
 * Dos usos en la misma página:
 *  1. Solicitud (con sesión activa): la persona digita el correo NUEVO y el
 *     backend (POST /auth/change-email) envía a esa dirección un correo de
 *     confirmación. El correo de la cuenta NO cambia hasta abrir ese enlace.
 *  2. Confirmación: el enlace del correo vuelve aquí con ?token=...; la
 *     página lo valida con POST /auth/confirm-email y avisa el resultado.
 */
export default function ModificarCorreo() {
  const navigate = useNavigate();
  const { usuario } = useAuth();
  const token = new URLSearchParams(window.location.search).get("token");
  const confirmando = useRef(false);
  const [correo, setCorreo] = useState("");
  const [correoConfirmar, setCorreoConfirmar] = useState("");
  const [enviando, setEnviando] = useState(false);

  // Si se llega desde el enlace del correo, se confirma el cambio de una vez.
  useEffect(() => {
    if (!token || confirmando.current) return;
    confirmando.current = true;
    confirmarCorreoApi(token)
      .then(() =>
        Swal.fire({
          title: "Correo confirmado",
          text: "Desde ahora inicia sesión con tu nuevo correo.",
          icon: "success",
          confirmButtonColor: "#E8600C",
          confirmButtonText: "Entendido",
        })
      )
      .catch((error) =>
        Swal.fire({
          title: "No se pudo confirmar el correo",
          text: error.message || "El enlace pudo haber vencido. Solicita el cambio de nuevo.",
          icon: "error",
          confirmButtonColor: "#E8600C",
          confirmButtonText: "Entendido",
        })
      )
      .finally(() => navigate("/", { replace: true }));
  }, [token, navigate]);

  const handleSubmit = async (evento) => {
    evento.preventDefault();

    if (!usuario) {
      Swal.fire({
        title: "Necesitas una sesión activa",
        text: "Inicia sesión, o entra desde el enlace de recuperación que te llegó por correo, para poder cambiar tu correo.",
        icon: "warning",
        confirmButtonColor: "#E8600C",
        confirmButtonText: "Entendido",
      });
      return;
    }

    if (correo.trim().toLowerCase() !== correoConfirmar.trim().toLowerCase()) {
      Swal.fire({
        title: "Los correos no coinciden",
        text: "Revisa que ambos campos tengan la misma dirección.",
        icon: "warning",
        confirmButtonColor: "#E8600C",
        confirmButtonText: "Entendido",
      });
      return;
    }

    setEnviando(true);
    try {
      await cambiarCorreoApi(correo);
      await Swal.fire({
        title: "Revisa tu nuevo correo",
        text: `Enviamos un enlace de confirmación a ${correo.trim()}. El cambio se aplica cuando lo abras.`,
        icon: "success",
        confirmButtonColor: "#E8600C",
        confirmButtonText: "Entendido",
      });
      navigate("/");
    } catch (error) {
      Swal.fire({
        title: "No se pudo enviar la confirmación",
        text: error.message || "Inténtalo de nuevo en unos minutos.",
        icon: "error",
        confirmButtonColor: "#E8600C",
        confirmButtonText: "Entendido",
      });
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="pantalla-recuperacion">
      <div className="tarjeta-recuperacion">
        <div className="acceso-brand">
          <img src={logoImg} alt="Kronos" className="acceso-brand__logo" />
        </div>

        <Link to="/recuperar-contrasena" className="enlace-boton">
          <i className="bi bi-chevron-double-left"></i> Volver
        </Link>

        <div className="recuperacion-encabezado">
          <h1>Actualizar correo electrónico</h1>
          <p className="subtitulo-fuerte">
            Escriba el nuevo correo de su cuenta. Le enviaremos un enlace de confirmación a esa dirección.
          </p>
        </div>

        {!usuario && (
          <div className="bloque-ayuda">
            <i className="bi bi-exclamation-triangle"></i>
            <p>
              No tiene una sesión activa. Inicie sesión o use el enlace de recuperación que le llegó por correo antes de continuar.
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="campo">
            <label htmlFor="correo"><i className="bi bi-envelope-plus"></i> Nuevo correo electrónico</label>
            <input
              type="email"
              id="correo"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              placeholder="Ingrese su correo electrónico"
              required
            />
          </div>

          <div className="campo">
            <label htmlFor="correoConfirmar"><i className="bi bi-envelope-exclamation-fill"></i> Confirmar nuevo correo electrónico</label>
            <input
              type="email"
              id="correoConfirmar"
              value={correoConfirmar}
              onChange={(e) => setCorreoConfirmar(e.target.value)}
              placeholder="Ingrese su correo electrónico"
              required
            />
          </div>

          <button type="submit" className="btn-primario--full" disabled={enviando}>
            {enviando
              ? "Enviando…"
              : <><i className="bi bi-envelope-check"></i> Enviar confirmación al nuevo correo</>}
          </button>
        </form>
      </div>
    </div>
  );
}
