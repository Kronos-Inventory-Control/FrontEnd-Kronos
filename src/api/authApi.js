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

export function cambiarCorreoApi(correo) {
  return apiFetch("/auth/change-email", { metodo: "POST", cuerpo: { correo } });
}

export function olvidoPasswordApi(correo) {
  return apiFetch("/auth/forgot-password", { metodo: "POST", cuerpo: { correo }, autenticada: false });
}

export function restablecerPasswordApi(token, nueva) {
  return apiFetch("/auth/reset-password", {
    metodo: "POST",
    cuerpo: { token, nueva },
    autenticada: false,
  });
}
