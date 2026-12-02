/**
 * Llamadas de autenticación al backend FastAPI.
 *   POST /auth/login   -> { access_token, token_type, expires_in }
 *   GET  /auth/me      -> perfil del usuario autenticado
 *   POST /auth/logout  -> 204 (revoca solo la sesión de este token)
 */
import { apiFetch } from "./client";

export function loginApi(email, password) {
  return apiFetch("/auth/login", {
    metodo: "POST",
    cuerpo: { email, password },
    autenticada: false,
  });
}

export function perfilApi() {
  return apiFetch("/auth/me");
}

export function logoutApi() {
  return apiFetch("/auth/logout", { metodo: "POST" });
}

export function registrarApi(datos) {
  return apiFetch("/auth/register", { metodo: "POST", cuerpo: datos, autenticada: false });
}

export function actualizarPerfilApi(datos) {
  return apiFetch("/auth/me", { metodo: "PATCH", cuerpo: datos });
}

/** «Mi perfil»: cambia la contraseña de quien tiene la sesión abierta. Pide la actual y la nueva. */
export function cambiarPasswordApi(actual, nueva) {
  return apiFetch("/auth/change-password", { metodo: "POST", cuerpo: { actual, nueva } });
}

/**
 * Cambio de correo, en dos pasos. NO requiere sesión: la persona demuestra
 * quién es con su cédula y su contraseña (sirve aunque ya no tenga acceso al
 * correo viejo).
 *  1. POST /auth/change-email {identificacion, password, correo}: el backend
 *     envía un código de 6 dígitos al correo NUEVO.
 *  2. POST /auth/confirm-email {identificacion, codigo}: si el código es
 *     correcto, el correo de la cuenta cambia.
 */
export function cambiarCorreoApi(identificacion, password, correo) {
  return apiFetch("/auth/change-email", {
    metodo: "POST",
    cuerpo: { identificacion: Number(identificacion), password, correo: correo.trim().toLowerCase() },
    autenticada: false,
  });
}

export function confirmarCorreoApi(identificacion, codigo) {
  return apiFetch("/auth/confirm-email", {
    metodo: "POST",
    cuerpo: { identificacion: Number(identificacion), codigo },
    autenticada: false,
  });
}

/**
 * Recuperación de contraseña, en tres pasos:
 *  1. POST /auth/forgot-password {correo}: envía un código de 6 dígitos al
 *     correo. Responde igual exista o no la cuenta (no revela cuentas).
 *  2. POST /auth/verify-reset-code {correo, codigo}: devuelve { reset_token }.
 *  3. POST /auth/reset-password {token, nueva}: guarda la nueva contraseña.
 */
export function olvidoPasswordApi(correo) {
  return apiFetch("/auth/forgot-password", {
    metodo: "POST",
    cuerpo: { correo: correo.trim().toLowerCase() },
    autenticada: false,
  });
}

export function verificarCodigoRecuperacionApi(correo, codigo) {
  return apiFetch("/auth/verify-reset-code", {
    metodo: "POST",
    cuerpo: { correo: correo.trim().toLowerCase(), codigo },
    autenticada: false,
  });
}

export function restablecerPasswordApi(token, nueva) {
  return apiFetch("/auth/reset-password", {
    metodo: "POST",
    cuerpo: { token, nueva },
    autenticada: false,
  });
}

/**
 * Elimina la cuenta de CLIENTE de quien tiene la sesión abierta.
 *   DELETE /auth/me {password} -> 204
 * El backend inhabilita y anonimiza la cuenta (conserva pedidos y garantías
 * como historial) y revoca todas sus sesiones.
 */
export function eliminarCuentaApi(password) {
  return apiFetch("/auth/me", { metodo: "DELETE", cuerpo: { password } });
}

/** Desactiva la cuenta de quien tiene la sesión abierta (cualquier rol). Pide la contraseña. */
export function desactivarCuentaApi(password) {
  return apiFetch("/auth/deactivate-account", { metodo: "POST", cuerpo: { password } });
}
