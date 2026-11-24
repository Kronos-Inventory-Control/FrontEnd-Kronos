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

export function cambiarPasswordApi(nueva) {
  return apiFetch("/auth/change-password", { metodo: "POST", cuerpo: { nueva } });
}

/**
 * Pide cambiar el correo de la cuenta (POST /auth/change-email). El backend
 * envía un correo de confirmación a la dirección NUEVA digitada; el cambio
 * solo queda hecho cuando la persona abre ese enlace.
 */
export function cambiarCorreoApi(correo) {
  return apiFetch("/auth/change-email", {
    metodo: "POST",
    cuerpo: {
      correo: correo.trim().toLowerCase(),
      urlConfirmar: `${window.location.origin}/modificar-correo`,
    },
  });
}

/** Confirma el cambio de correo con el token que llegó en el enlace (POST /auth/confirm-email). */
export function confirmarCorreoApi(token) {
  return apiFetch("/auth/confirm-email", { metodo: "POST", cuerpo: { token }, autenticada: false });
}

/**
 * Pide al backend que envíe al correo digitado el enlace para restablecer la
 * contraseña (POST /auth/forgot-password). El backend arma y manda el correo;
 * `urlRestablecer` es la página del front a la que debe apuntar el enlace
 * (se le agrega ?token=...). Siempre responde igual exista o no el correo,
 * para no revelar qué cuentas están registradas.
 */
export function olvidoPasswordApi(correo) {
  return apiFetch("/auth/forgot-password", {
    metodo: "POST",
    cuerpo: {
      correo: correo.trim().toLowerCase(),
      urlRestablecer: `${window.location.origin}/cambiar-contrasena`,
    },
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
