import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import logoImg from "../../assets/img/logo.png";
import { olvidoPasswordApi } from "../../api/authApi";
import "../../assets/css/M_index.css";
import "../../assets/css/recuperacion.css";

/**
 * Recuperación de contraseña · paso 1.
 *
 * La persona digita su correo y el backend (POST /auth/forgot-password)
 * le envía a ESE correo un enlace con un token de un solo uso. El enlace
 * abre /cambiar-contrasena?token=..., donde se escribe la nueva clave.
 * Por seguridad el backend responde igual exista o no la cuenta.
 */
export default function OlvidoContra() {
  const navigate = useNavigate();
  const [correo, setCorreo] = useState("");
  const [enviando, setEnviando] = useState(false);

  const handleSubmit = async (evento) => {
    evento.preventDefault();
    const correoLimpio = correo.trim().toLowerCase();
    setEnviando(true);
    try {
      await olvidoPasswordApi(correoLimpio);
      navigate("/restablecimiento-contrasena", { state: { correo: correoLimpio } });
    } catch (error) {
      Swal.fire({
        title: "No se pudo enviar el correo",
        text: error.message || "Revisa el correo e inténtalo de nuevo.",
        icon: "error",
        confirmButtonColor: "#E8600C",
        confirmButtonText: "Entendido",
      });
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="pantalla-recuperacion pantalla-recuperacion--olvido">
      <div className="tarjeta-olvido">
        <div className="olvido-form">
          <img src={logoImg} alt="Kronos" className="olvido-form__logo" />

          <h1>Recuperación de contraseña</h1>
          <p className="olvido-form__texto">
            Escribe el correo de tu cuenta y te enviaremos un enlace para crear una nueva contraseña.
          </p>

          <form onSubmit={handleSubmit}>
            <label htmlFor="correo">Correo electrónico</label>
            <input
              type="email"
              id="correo"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              placeholder="nombre@kronos.com"
              autoComplete="email"
              required
            />

            <button type="submit" className="btn-primario--full" disabled={enviando}>
              {enviando ? "Enviando…" : "Enviar enlace al correo"} <i className="bi bi-arrow-right"></i>
            </button>
          </form>

          <Link to="/" className="olvido-form__volver">
            <i className="bi bi-arrow-left"></i> Volver al inicio
          </Link>
        </div>

        {/* OJO: no usar <aside> aquí: panel-base.css le pone ancho 250px y alto 500vh a todos los <aside> de la app. */}
        <div className="olvido-panel">
          <div className="olvido-panel__icono" aria-hidden="true">
            <i className="fa-solid fa-shield"></i>
            <i className="fa-solid fa-shield-halved"></i>
          </div>
          <h2>Kronos Security</h2>
          <p>Recuperación segura de cuentas para operarios y administradores.</p>
        </div>
      </div>
    </div>
  );
}
