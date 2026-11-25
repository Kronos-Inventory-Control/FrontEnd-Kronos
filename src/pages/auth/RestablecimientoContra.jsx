import { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import logoImg from "../../assets/img/logo.png";
import { olvidoPasswordApi, verificarCodigoRecuperacionApi } from "../../api/authApi";
import "../../assets/css/M_index.css";
import "../../assets/css/recuperacion.css";

const ESPERA_REENVIO = 60; // segundos antes de poder pedir otro código

/**
 * Recuperación de contraseña · paso 2 ("revisa tu correo").
 *
 * La persona escribe el código de 6 dígitos que le llegó al correo
 * (POST /auth/verify-reset-code). Si es correcto, el backend entrega un
 * permiso de corta duración que se pasa al paso 3 (/cambiar-contrasena)
 * por el estado del router (no viaja en la URL).
 * También permite reenviar el código (espera de 60 s).
 * Si se entra directo a esta URL, sin haber digitado un correo, se vuelve
 * al paso 1.
 */
export default function RestablecimientoContra() {
  const location = useLocation();
  const navigate = useNavigate();
  const correo = location.state?.correo;
  const [codigo, setCodigo] = useState("");
  const [espera, setEspera] = useState(ESPERA_REENVIO);
  const [reenviando, setReenviando] = useState(false);
  const [verificando, setVerificando] = useState(false);

  useEffect(() => {
    if (espera <= 0) return undefined;
    const t = setTimeout(() => setEspera((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [espera]);

  if (!correo) return <Navigate to="/recuperar-contrasena" replace />;

  const verificar = async (evento) => {
    evento.preventDefault();
    if (codigo.length !== 6) return;
    setVerificando(true);
    try {
      const { reset_token } = await verificarCodigoRecuperacionApi(correo, codigo);
      navigate("/cambiar-contrasena", { state: { resetToken: reset_token, correo }, replace: true });
    } catch (error) {
      setCodigo("");
      Swal.fire({
        title: "Código incorrecto",
        text: error.message || "Revisa el código e inténtalo de nuevo.",
        icon: "error",
        confirmButtonColor: "#E8600C",
        confirmButtonText: "Entendido",
      });
    } finally {
      setVerificando(false);
    }
  };

  const reenviar = async () => {
    setReenviando(true);
    try {
      await olvidoPasswordApi(correo);
      setEspera(ESPERA_REENVIO);
      setCodigo("");
      Swal.fire({
        title: "Código reenviado",
        text: `Si ${correo} está registrado, enviamos un nuevo código. Revisa también la carpeta de spam.`,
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
            Si <strong>{correo}</strong> está registrado, te enviamos un código de 6 dígitos.
            Revisa también la carpeta de spam; el código vence en 10 minutos.
          </p>
        </div>

        <form onSubmit={verificar}>
          <div className="campo">
            <label htmlFor="codigo"><i className="bi bi-shield-lock-fill"></i> Código de verificación</label>
            <input
              type="text"
              id="codigo"
              className="input-codigo"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={codigo}
              onChange={(e) => setCodigo(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="000000"
              required
            />
          </div>

          <button type="submit" className="btn-primario--full" disabled={verificando || codigo.length !== 6}>
            {verificando ? "Verificando…" : "Verificar código"}
          </button>
        </form>

        <button
          type="button"
          className="btn-rec-contorno"
          onClick={reenviar}
          disabled={espera > 0 || reenviando}
        >
          <i className="bi bi-envelope-arrow-up"></i>
          {reenviando ? "Reenviando…" : espera > 0 ? `Reenviar código en ${espera} s` : "Reenviar código"}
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
