import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import logoImg from "../../assets/img/logo.png";
import { cambiarCorreoApi, confirmarCorreoApi } from "../../api/authApi";
import { useAuth } from "../../context/AuthContext";
import "../../assets/css/M_index.css";
import "../../assets/css/recuperacion.css";

const ESPERA_REENVIO = 60; // segundos antes de poder pedir otro código

/**
 * Cambiar el correo asociado a la cuenta, en 2 pasos dentro de la misma página.
 * No hace falta tener sesión (sirve si se perdió el acceso al correo viejo):
 *  1. La persona escribe su cédula, su contraseña y el correo NUEVO (dos
 *     veces). El backend (POST /auth/change-email) envía un código de 6
 *     dígitos a esa dirección. El correo de la cuenta NO cambia todavía.
 *  2. Escribe el código (POST /auth/confirm-email). Si es correcto, el correo
 *     queda cambiado. Con sesión abierta, la cédula se rellena sola.
 */
export default function ModificarCorreo() {
  const navigate = useNavigate();
  const { usuario, recargarPerfil } = useAuth();
  const [cedula, setCedula] = useState(usuario?.identificacion ? String(usuario.identificacion) : "");
  const [correo, setCorreo] = useState("");
  const [correoConfirmar, setCorreoConfirmar] = useState("");
  const [password, setPassword] = useState("");
  const [enviado, setEnviado] = useState(null); // correo al que se envió el código
  const [codigo, setCodigo] = useState("");
  const [espera, setEspera] = useState(0);
  const [enviando, setEnviando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);

  // Si la sesión termina de cargar después de abrir la página, se rellena la cédula.
  useEffect(() => {
    if (usuario?.identificacion) setCedula((c) => c || String(usuario.identificacion));
  }, [usuario]);

  useEffect(() => {
    if (espera <= 0) return undefined;
    const t = setTimeout(() => setEspera((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [espera]);

  const aviso = (icon, title, text) =>
    Swal.fire({ title, text, icon, confirmButtonColor: "#E8600C", confirmButtonText: "Entendido" });

  const pedirCodigo = async () => {
    setEnviando(true);
    try {
      const respuesta = await cambiarCorreoApi(cedula, password, correo);
      setEnviado(respuesta.correo);
      setEspera(ESPERA_REENVIO);
      setCodigo("");
      return true;
    } catch (error) {
      aviso("error", "No se pudo enviar el código", error.message || "Inténtalo de nuevo en unos minutos.");
      return false;
    } finally {
      setEnviando(false);
    }
  };

  const handleSubmit = async (evento) => {
    evento.preventDefault();

    if (correo.trim().toLowerCase() !== correoConfirmar.trim().toLowerCase()) {
      aviso("warning", "Los correos no coinciden", "Revisa que ambos campos tengan la misma dirección.");
      return;
    }

    await pedirCodigo();
  };

  const reenviar = async () => {
    if (await pedirCodigo()) {
      aviso("success", "Código reenviado", `Enviamos un nuevo código a ${correo.trim()}.`);
    }
  };

  const confirmar = async (evento) => {
    evento.preventDefault();
    if (codigo.length !== 6) return;
    setConfirmando(true);
    try {
      await confirmarCorreoApi(cedula, codigo);
      if (usuario) await recargarPerfil();
      await aviso("success", "Correo actualizado", "Desde ahora inicia sesión con tu nuevo correo.");
      navigate("/");
    } catch (error) {
      setCodigo("");
      aviso("error", "No se pudo confirmar el correo", error.message || "Revisa el código e inténtalo de nuevo.");
    } finally {
      setConfirmando(false);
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
            {enviado
              ? `Escriba el código de 6 dígitos que enviamos a ${enviado}. Vence en 10 minutos.`
              : "Escriba su cédula, su contraseña y el nuevo correo de su cuenta. Le enviaremos un código de verificación a esa dirección."}
          </p>
        </div>

        {!enviado ? (
          <form onSubmit={handleSubmit}>
            <div className="campo">
              <label htmlFor="cedula"><i className="bi bi-person-vcard"></i> Cédula (identificación)</label>
              <input
                type="text"
                id="cedula"
                inputMode="numeric"
                value={cedula}
                onChange={(e) => setCedula(e.target.value.replace(/\D/g, ""))}
                readOnly={Boolean(usuario?.identificacion)}
                placeholder="Ingrese su número de identificación"
                required
              />
            </div>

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

            <div className="campo">
              <label htmlFor="passwordActual"><i className="bi bi-key-fill"></i> Contraseña</label>
              <input
                type="password"
                id="passwordActual"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                placeholder="Ingrese su contraseña"
                required
              />
            </div>

            <button type="submit" className="btn-primario--full" disabled={enviando}>
              {enviando
                ? "Enviando…"
                : <><i className="bi bi-envelope-check"></i> Enviar código al nuevo correo</>}
            </button>
          </form>
        ) : (
          <>
            <form onSubmit={confirmar}>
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

              <button type="submit" className="btn-primario--full" disabled={confirmando || codigo.length !== 6}>
                {confirmando ? "Confirmando…" : "Confirmar nuevo correo"}
              </button>
            </form>

            <button
              type="button"
              className="btn-rec-contorno"
              onClick={reenviar}
              disabled={espera > 0 || enviando}
            >
              <i className="bi bi-envelope-arrow-up"></i>
              {enviando ? "Reenviando…" : espera > 0 ? `Reenviar código en ${espera} s` : "Reenviar código"}
            </button>

            <button type="button" className="enlace-boton" onClick={() => setEnviado(null)}>
              <i className="bi bi-pencil"></i> Cambiar el correo digitado
            </button>
          </>
        )}
      </div>
    </div>
  );
}
