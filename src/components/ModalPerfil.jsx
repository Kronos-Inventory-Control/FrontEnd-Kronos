import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import { actualizarPerfilApi, cambiarPasswordApi, desactivarCuentaApi } from "../api/authApi";
import { useAuth } from "../context/AuthContext";
import "../assets/css/perfil-modal.css";

/**
 * Mi perfil · Modal compartido por todos los roles (cliente, jefe, empleado, proveedor y administrador).
 * Permite ver y editar los datos personales (PATCH /auth/me), cambiar la contraseña
 * (POST /auth/change-password, pide la actual) y desactivar la propia cuenta
 * (POST /auth/deactivate-account, pide la contraseña). Se abre desde el icono de usuario de cada portal.
 *
 * Se dibuja con un portal directamente en <body>: así queda fuera del <header> del jefe y del proveedor
 * y de sus estilos (reset de .proveedor-scope, tema global), y se ve idéntico en los tres portales.
 */

const ETIQUETAS_ROL = {
  cliente: "Cliente",
  proveedor: "Proveedor",
  jefe: "Jefe de inventario",
  empleado: "Empleado",
  administrador: "Administrador",
};

const MIN_PASSWORD = 12; // igual que el backend (MIN_PASSWORD_LENGTH)
const CLAVES_INICIALES = { actual: "", nueva: "", confirmar: "" };
const CAMPOS_INICIALES = { nombre: "", apellido: "", telefono: "", direccion: "", localidad: "", barrio: "" };

function iniciales(nombre, apellido) {
  return `${(nombre || "?").trim()[0] || "?"}${(apellido || "").trim()[0] || ""}`.toUpperCase();
}

export default function ModalPerfil({ abierto, alCerrar }) {
  const navigate = useNavigate();
  const { usuario, perfil, recargarPerfil, cerrarSesion, eliminarCuenta } = useAuth();
  const [eliminando, setEliminando] = useState(false);
  const [form, setForm] = useState(CAMPOS_INICIALES);
  const [guardando, setGuardando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [password, setPassword] = useState("");
  const [desactivando, setDesactivando] = useState(false);
  const [cambiandoClave, setCambiandoClave] = useState(false);
  const [claves, setClaves] = useState(CLAVES_INICIALES);
  const [verClaves, setVerClaves] = useState(false);
  const [guardandoClave, setGuardandoClave] = useState(false);

  // Carga los datos del perfil cada vez que se abre el modal.
  useEffect(() => {
    if (!abierto) return;
    setForm({
      nombre: perfil?.nombre || "",
      apellido: perfil?.apellido || "",
      telefono: perfil?.telefono || "",
      direccion: perfil?.direccion || "",
      localidad: perfil?.localidad || "",
      barrio: perfil?.barrio || "",
    });
    setConfirmando(false);
    setPassword("");
  }, [perfil, abierto]);

  // Al abrir el modal, la sección de contraseña vuelve a empezar cerrada y vacía.
  useEffect(() => {
    if (!abierto) return;
    setCambiandoClave(false);
    setClaves(CLAVES_INICIALES);
    setVerClaves(false);
  }, [abierto]);

  // Cierra con la tecla Escape y bloquea el scroll del fondo mientras está abierto.
  useEffect(() => {
    if (!abierto) return undefined;
    const alPresionar = (e) => e.key === "Escape" && alCerrar();
    document.addEventListener("keydown", alPresionar);
    const overflowPrevio = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", alPresionar);
      document.body.style.overflow = overflowPrevio;
    };
  }, [abierto, alCerrar]);

  if (!usuario || !abierto) return null;

  const esAdministrador = perfil?.rol === "administrador";
  const actualizarClave = (campo) => (e) => setClaves((actual) => ({ ...actual, [campo]: e.target.value }));
  const actualizar = (campo) => (e) => setForm((actual) => ({ ...actual, [campo]: e.target.value }));

  const guardar = async (evento) => {
    evento.preventDefault();
    setGuardando(true);
    try {
      await actualizarPerfilApi(form);
      await recargarPerfil();
      Swal.fire({
        icon: "success",
        title: "Perfil actualizado",
        text: "Tus datos se guardaron correctamente.",
        confirmButtonColor: "#E8600C",
        timer: 2200,
      });
      alCerrar();
    } catch (error) {
      Swal.fire({ icon: "error", title: "No se pudo guardar", text: error.message, confirmButtonColor: "#E8600C" });
    } finally {
      setGuardando(false);
    }
  };

  const cerrarCambioClave = () => {
    setCambiandoClave(false);
    setClaves(CLAVES_INICIALES);
    setVerClaves(false);
  };

  const cambiarClave = async (evento) => {
    evento.preventDefault();
    if (claves.nueva.length < MIN_PASSWORD) {
      Swal.fire({ icon: "warning", title: "Contraseña muy corta", text: `Usa al menos ${MIN_PASSWORD} caracteres.`, confirmButtonColor: "#E8600C" });
      return;
    }
    if (claves.nueva !== claves.confirmar) {
      Swal.fire({ icon: "warning", title: "Las contraseñas no coinciden", text: "Revisa que la nueva y su confirmación sean iguales.", confirmButtonColor: "#E8600C" });
      return;
    }
    setGuardandoClave(true);
    try {
      await cambiarPasswordApi(claves.actual, claves.nueva);
      cerrarCambioClave();
      Swal.fire({ icon: "success", title: "Contraseña actualizada", text: "Úsala la próxima vez que inicies sesión.", confirmButtonColor: "#E8600C", timer: 2400 });
    } catch (error) {
      Swal.fire({ icon: "error", title: "No se pudo cambiar la contraseña", text: error.message, confirmButtonColor: "#E8600C" });
    } finally {
      setGuardandoClave(false);
    }
  };

  const desactivar = async (evento) => {
    evento.preventDefault();
    setDesactivando(true);
    try {
      await desactivarCuentaApi(password);
      await Swal.fire({
        icon: "success",
        title: "Cuenta desactivada",
        text: "Cerraremos tu sesión. Si quieres volver, un administrador puede reactivar tu cuenta.",
        confirmButtonColor: "#E8600C",
      });
      alCerrar();
      try {
        await cerrarSesion();
      } catch {
        /* la sesión ya fue revocada en el servidor */
      }
      navigate("/", { replace: true });
    } catch (error) {
      Swal.fire({ icon: "error", title: "No se pudo desactivar", text: error.message, confirmButtonColor: "#E8600C" });
    } finally {
      setDesactivando(false);
    }
  };

  // Solo clientes: elimina (anonimiza) la cuenta con DELETE /auth/me.
  const eliminar = async () => {
    const { isConfirmed, value: clave } = await Swal.fire({
      icon: "warning",
      title: "¿Eliminar tu cuenta?",
      html:
        "Esta acción es <b>permanente</b>: perderás el acceso y se borrarán tus datos personales. " +
        "Tu historial de compras se conserva sin identificarte.<br>Para confirmar, escribe tu contraseña.",
      input: "password",
      inputPlaceholder: "Tu contraseña",
      inputAttributes: { autocomplete: "current-password" },
      showCancelButton: true,
      confirmButtonText: "Sí, eliminar mi cuenta",
      cancelButtonText: "Cancelar",
      confirmButtonColor: "#dc3545",
      cancelButtonColor: "#6C7278",
      inputValidator: (valor) => (!valor ? "Debes escribir tu contraseña." : undefined),
    });
    if (!isConfirmed) return;

    setEliminando(true);
    try {
      await eliminarCuenta(clave);
      alCerrar();
      await Swal.fire({
        icon: "success",
        title: "Cuenta eliminada",
        text: "Tu cuenta se eliminó correctamente.",
        confirmButtonColor: "#E8600C",
      });
      navigate("/", { replace: true });
    } catch (error) {
      Swal.fire({ icon: "error", title: "No se pudo eliminar la cuenta", text: error.message, confirmButtonColor: "#E8600C" });
    } finally {
      setEliminando(false);
    }
  };

  return createPortal(
    <div className="kp-overlay" onMouseDown={(e) => e.target === e.currentTarget && alCerrar()}>
      <div className="kp-modal" role="dialog" aria-modal="true" aria-labelledby="kp-titulo">
        <header className="kp-header">
          <div className="kp-avatar" aria-hidden="true">{iniciales(form.nombre, form.apellido)}</div>
          <div className="kp-header__texto">
            <h2 id="kp-titulo">Mi perfil</h2>
            <p>
              {`${form.nombre} ${form.apellido}`.trim() || usuario.email}
              <span className="kp-rol">{ETIQUETAS_ROL[perfil?.rol] || "Usuario"}</span>
            </p>
          </div>
          <button type="button" className="kp-cerrar" onClick={alCerrar} aria-label="Cerrar">
            <i className="bi bi-x-lg"></i>
          </button>
        </header>

        <form className="kp-cuerpo" onSubmit={guardar}>
          <h3 className="kp-seccion"><i className="bi bi-person"></i> Datos personales</h3>
          <div className="kp-grid">
            <label className="kp-campo kp-campo--ancho">
              <span>Correo electrónico</span>
              <input type="email" value={usuario.email || ""} disabled />
              <small>Para cambiarlo usa «Modificar correo» desde el inicio de sesión.</small>
            </label>
            <label className="kp-campo">
              <span>Nombre</span>
              <input type="text" value={form.nombre} onChange={actualizar("nombre")} required maxLength={45} />
            </label>
            <label className="kp-campo">
              <span>Apellido</span>
              <input type="text" value={form.apellido} onChange={actualizar("apellido")} maxLength={45} />
            </label>
            <label className="kp-campo kp-campo--ancho">
              <span>Teléfono</span>
              <input type="tel" value={form.telefono} onChange={actualizar("telefono")} maxLength={20} placeholder="+57 300 000 0000" />
            </label>
          </div>

          <h3 className="kp-seccion"><i className="bi bi-geo-alt"></i> Ubicación</h3>
          <div className="kp-grid">
            <label className="kp-campo">
              <span>Localidad</span>
              <input type="text" value={form.localidad} onChange={actualizar("localidad")} maxLength={45} placeholder="Ej. Usme" />
            </label>
            <label className="kp-campo">
              <span>Barrio</span>
              <input type="text" value={form.barrio} onChange={actualizar("barrio")} maxLength={45} />
            </label>
            <label className="kp-campo kp-campo--ancho">
              <span>Dirección</span>
              <input type="text" value={form.direccion} onChange={actualizar("direccion")} maxLength={200} />
            </label>
          </div>

          <div className="kp-acciones">
            <button type="button" className="kp-btn kp-btn--suave" onClick={alCerrar}>Cancelar</button>
            <button type="submit" className="kp-btn kp-btn--primario" disabled={guardando}>
              {guardando ? "Guardando…" : "Guardar cambios"}
            </button>
          </div>
        </form>

        <section className="kp-zona kp-zona--clave">
          <h3 className="kp-seccion"><i className="bi bi-key"></i> Contraseña</h3>
          {!cambiandoClave ? (
            <div className="kp-zona__fila">
              <p className="kp-zona__texto">Cámbiala cuando quieras. Te pediremos la actual para confirmar que eres tú.</p>
              <button type="button" className="kp-btn kp-btn--suave" onClick={() => setCambiandoClave(true)}>
                Cambiar contraseña
              </button>
            </div>
          ) : (
            <form className="kp-confirmar" onSubmit={cambiarClave}>
              <div className="kp-grid">
                <label className="kp-campo kp-campo--ancho">
                  <span>Contraseña actual</span>
                  <input
                    type={verClaves ? "text" : "password"}
                    value={claves.actual}
                    onChange={actualizarClave("actual")}
                    autoComplete="current-password"
                    maxLength={128}
                    required
                    autoFocus
                  />
                </label>
                <label className="kp-campo">
                  <span>Contraseña nueva</span>
                  <input
                    type={verClaves ? "text" : "password"}
                    value={claves.nueva}
                    onChange={actualizarClave("nueva")}
                    autoComplete="new-password"
                    minLength={MIN_PASSWORD}
                    maxLength={128}
                    required
                  />
                  <small>Mínimo {MIN_PASSWORD} caracteres.</small>
                </label>
                <label className="kp-campo">
                  <span>Confirmar contraseña nueva</span>
                  <input
                    type={verClaves ? "text" : "password"}
                    value={claves.confirmar}
                    onChange={actualizarClave("confirmar")}
                    autoComplete="new-password"
                    minLength={MIN_PASSWORD}
                    maxLength={128}
                    required
                  />
                </label>
              </div>
              <label className="kp-check">
                <input type="checkbox" checked={verClaves} onChange={(e) => setVerClaves(e.target.checked)} />
                <span>Mostrar contraseñas</span>
              </label>
              <div className="kp-acciones">
                <button type="button" className="kp-btn kp-btn--suave" onClick={cerrarCambioClave}>Cancelar</button>
                <button type="submit" className="kp-btn kp-btn--primario" disabled={guardandoClave}>
                  {guardandoClave ? "Guardando…" : "Guardar contraseña"}
                </button>
              </div>
            </form>
          )}
        </section>

        <section className="kp-zona">
          <h3 className="kp-seccion kp-seccion--peligro"><i className="bi bi-shield-exclamation"></i> Zona de cuenta</h3>
          {esAdministrador ? (
            <p className="kp-zona__texto">La cuenta de administrador principal no puede desactivarse.</p>
          ) : !confirmando ? (
            <div className="kp-zona__fila">
              <p className="kp-zona__texto">
                Si desactivas tu cuenta no podrás iniciar sesión. Tu historial se conserva y un administrador puede reactivarla.
              </p>
              <button type="button" className="kp-btn kp-btn--peligro-suave" onClick={() => setConfirmando(true)}>
                Desactivar mi cuenta
              </button>
              {perfil?.rol === "cliente" && (
                <button type="button" className="kp-btn kp-btn--peligro" onClick={eliminar} disabled={eliminando}>
                  {eliminando ? "Eliminando…" : "Eliminar mi cuenta"}
                </button>
              )}
            </div>
          ) : (
            <form className="kp-confirmar" onSubmit={desactivar}>
              <label className="kp-campo">
                <span>Escribe tu contraseña para confirmar</span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                  autoFocus
                />
              </label>
              <div className="kp-acciones">
                <button type="button" className="kp-btn kp-btn--suave" onClick={() => { setConfirmando(false); setPassword(""); }}>
                  Volver
                </button>
                <button type="submit" className="kp-btn kp-btn--peligro" disabled={desactivando || !password}>
                  {desactivando ? "Desactivando…" : "Sí, desactivar mi cuenta"}
                </button>
              </div>
            </form>
          )}
        </section>
      </div>
    </div>,
    document.body
  );
}
