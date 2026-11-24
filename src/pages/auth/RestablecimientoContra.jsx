import { useEffect, useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import Swal from "sweetalert2";
import logoImg from "../../assets/img/logo.png";
import { olvidoPasswordApi } from "../../api/authApi";
import "../../assets/css/M_index.css";
import "../../assets/css/recuperacion.css";

const ESPERA_REENVIO = 60; // segundos antes de poder pedir otro correo

/**
 * Recuperación de contraseña · paso 2 ("revisa tu correo").
 *
 * Confirma a qué dirección se envió el enlace y permite reenviarlo
 * (con una espera de 60 s para no saturar el servidor de correo).
 * Si se entra directo a esta URL, sin haber digitado un correo, se
 * vuelve al paso 1.
 */
export default function RestablecimientoContra() {
  const location = useLocation();
  const correo = location.state?.correo;
  const [espera, setEspera] = useState(ESPERA_REENVIO);
  const [reenviando, setReenviando] = useState(false);

  useEffect(() => {
    if (espera <= 0) return undefined;
    const t = setTimeout(() => setEspera((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [espera]);

  if (!correo) return <Navigate to="/recuperar-contrasena" replace />;

  const reenviar = async () => {
    setReenviando(true);
    try {
      await olvidoPasswordApi(correo);
      setEspera(ESPERA_REENVIO);
      Swal.fire({
        title: "Correo reenviado",
        text: `Enviamos un nuevo enlace a ${correo}. Revisa también la carpeta de spam.`,
        icon: "success",
        confirmButtonColor: "#E8600C",
        confirmButtonText: "Entendido",
      });
    } catch (error) {
      Swal.fire({
        title: "No se pudo reenviar",
        text: error.message || "Inténtalo de nuevo en unos minutos.",
        icon: "error",
        confirmButtonColor: "#E8600C",
        confirmButtonText: "Entendido",
      });
    } finally {
      setReenviando(false);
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
          <h1>Revisa tu correo</h1>
          <p>
            Si <strong>{correo}</strong> está registrado, te enviamos un enlace para restablecer tu contraseña.
            Revisa también la carpeta de spam; el enlace vence en pocos minutos.
          </p>
        </div>

        <button
          type="button"
          className="btn-rec-contorno"
          onClick={reenviar}
          disabled={espera > 0 || reenviando}
        >
          <i className="bi bi-envelope-arrow-up"></i>
          {reenviando ? "Reenviando…" : espera > 0 ? `Reenviar correo en ${espera} s` : "Reenviar correo"}
        </button>

        <hr />

        <p className="rec-pregunta">¿No tiene acceso al correo?</p>

        <div className="bloque-ayuda">
          <i className="bi bi-chat-dots"></i>
          <p>Si ya no puede abrir ese correo, puede actualizar la dirección asociada a su cuenta.</p>
          <Link to="/modificar-correo" className="btn-primario--full btn-primario--compacto">
            Modificar correo electrónico
          </Link>
        </div>
      </div>
    </div>
  );
}
