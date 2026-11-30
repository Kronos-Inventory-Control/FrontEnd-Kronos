import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import logoImg from "../../assets/img/logo.png";
import { restablecerPasswordApi } from "../../api/authApi";
import "../../assets/css/M_index.css";
import "../../assets/css/recuperacion.css";

const MIN_PASSWORD = 12; // igual que el backend (MIN_PASSWORD_LENGTH)

/**
 * Recuperación de contraseña · paso 3: nueva contraseña.
 *
 * Llega aquí desde /restablecimiento-contrasena con el permiso de corta
 * duración (`resetToken`) que el backend entrega al verificar el código:
 * se guarda con POST /auth/reset-password. Quien ya tiene sesión cambia su
 * contraseña desde «Mi perfil» (POST /auth/change-password, pide la actual).
 */
export default function CambiarContra() {
  const navigate = useNavigate();
  const location = useLocation();
  const resetToken = location.state?.resetToken;
  const hayToken = Boolean(resetToken);
  const [nuevaContra, setNuevaContra] = useState("");
  const [confirmarContra, setConfirmarContra] = useState("");
  const [guardando, setGuardando] = useState(false);

  const handleSubmit = async (evento) => {
    evento.preventDefault();

    if (nuevaContra.length < MIN_PASSWORD) {
      Swal.fire({
        title: "Contraseña muy corta",
        text: `Usa al menos ${MIN_PASSWORD} caracteres.`,
        icon: "warning",
        confirmButtonColor: "#E8600C",
        confirmButtonText: "Entendido",
      });
      return;
    }

    if (nuevaContra !== confirmarContra) {
      Swal.fire({
        title: "Las contraseñas no coinciden",
        text: "Revisa que ambos campos sean iguales.",
        icon: "warning",
        confirmButtonColor: "#E8600C",
        confirmButtonText: "Entendido",
      });
      return;
    }

    if (!resetToken) {
      Swal.fire({
        title: "Falta verificar el código",
        text: "Solicita el código de recuperación en tu correo, o cambia tu contraseña desde «Mi perfil».",
        icon: "warning",
        confirmButtonColor: "#E8600C",
        confirmButtonText: "Entendido",
      });
      return;
    }

    setGuardando(true);
    try {
      await restablecerPasswordApi(resetToken, nuevaContra);

      await Swal.fire({
        title: "¡Contraseña actualizada!",
        text: "Ya puedes usarla para iniciar sesión.",
        icon: "success",
        confirmButtonColor: "#E8600C",
        confirmButtonText: "Entendido",
      });
      navigate("/");
    } catch (error) {
      Swal.fire({
        title: "No se pudo cambiar la contraseña",
        text:
          error.message ||
          "La verificación pudo haber vencido. Vuelve a solicitar la recuperación.",
        icon: "error",
        confirmButtonColor: "#E8600C",
        confirmButtonText: "Entendido",
      });
    } finally {
      setGuardando(false);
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

        <hr />

        <div className="recuperacion-encabezado">
          <h1>Restablecimiento de contraseña</h1>
        </div>

        {/* Sin enlace de recuperación ni sesión el cambio no es posible: se avisa antes de llenar el formulario */}
        {!hayToken && (
          <div className="bloque-ayuda">
            <i className="bi bi-exclamation-triangle"></i>
            <p>
              Para cambiar tu contraseña primero verifica el código que enviamos a tu correo.
              Si no lo tienes o ya venció, solicita uno nuevo.
            </p>
            <Link to="/recuperar-contrasena" className="btn-primario--full btn-primario--compacto">
              Solicitar un nuevo código
            </Link>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="campo">
            <label htmlFor="nuevaContra"><i className="bi bi-key-fill"></i> Nueva contraseña</label>
            <input
              type="password"
              id="nuevaContra"
              value={nuevaContra}
              onChange={(e) => setNuevaContra(e.target.value)}
              minLength={MIN_PASSWORD}
              placeholder="Ingrese su nueva contraseña"
              required
            />
          </div>

          <div className="campo">
            <label htmlFor="confirmarContra"><i className="bi bi-key-fill"></i> Confirmar nueva contraseña</label>
            <input
              type="password"
              id="confirmarContra"
              value={confirmarContra}
              onChange={(e) => setConfirmarContra(e.target.value)}
              minLength={MIN_PASSWORD}
              placeholder="Repita su nueva contraseña"
              required
            />
          </div>

          <button type="submit" className="btn-primario--full" disabled={guardando}>
            {guardando ? "Guardando…" : "Confirmar cambios"}
          </button>
        </form>
      </div>
    </div>
  );
}
