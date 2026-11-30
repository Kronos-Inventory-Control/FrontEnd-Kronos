import { notificarCambioDeRuta } from "./cambios";

/**
 * Cliente HTTP único hacia el backend FastAPI de Kronos.
 *
 * Cliente HTTP del backend propio (FastAPI + MySQL).
 * Se encarga de:
 *   1. La URL base (VITE_API_URL en el .env.local).
 *   2. Enviar el JWT en la cabecera "Authorization: Bearer <token>".
 *   3. Convertir los errores del backend en mensajes legibles (ApiError).
 *   4. Avisar a la app cuando el token ya no sirve (401): venció, la sesión
 *      se revocó con logout o pasaron 30 minutos de inactividad.
 *
 * El token se guarda en sessionStorage: sobrevive a recargar la página y se
 * borra al cerrar la pestaña.
 */

export const API_URL = (
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api/v1"
).replace(/\/$/, "");

const TOKEN_KEY = "kronos_access_token";

// ---------------------------------------------------------------
// Token
// ---------------------------------------------------------------

export function obtenerToken() {
  try {
    return sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function guardarToken(token) {
  try {
    sessionStorage.setItem(TOKEN_KEY, token);
  } catch {
    /* sessionStorage no disponible: la sesión durará solo en memoria de la página */
  }
}

export function borrarToken() {
  try {
    sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    /* nada que borrar */
  }
}

// ---------------------------------------------------------------
// Aviso de sesión inválida (lo registra AuthContext)
// ---------------------------------------------------------------

let alSesionInvalida = null;

export function registrarAlSesionInvalida(funcion) {
  alSesionInvalida = funcion;
}

// ---------------------------------------------------------------
// Errores
// ---------------------------------------------------------------

export class ApiError extends Error {
  constructor(mensaje, estado = 0) {
    super(mensaje);
    this.name = "ApiError";
    this.estado = estado;
  }
}

function extraerMensaje(estado, cuerpo) {
  if (estado === 422) {
    // FastAPI devuelve una lista de errores: se muestra el primero, legible.
    const primero = Array.isArray(cuerpo?.detail) ? cuerpo.detail[0] : null;
    if (primero?.msg) {
      const campo = Array.isArray(primero.loc) ? primero.loc[primero.loc.length - 1] : "";
      const esNumero = typeof campo === "number";
      return `Dato no válido${campo && !esNumero ? ` en «${campo}»` : ""}: ${primero.msg}.`;
    }
    return "Los datos enviados no son válidos. Revísalos e inténtalo de nuevo.";
  }
  if (cuerpo && typeof cuerpo.detail === "string") {
    return cuerpo.detail;
  }
  if (estado >= 500) {
    return "El servidor tuvo un problema. Inténtalo de nuevo en unos minutos.";
  }
  return "No se pudo completar la solicitud.";
}

// ---------------------------------------------------------------
// Petición base
// ---------------------------------------------------------------

/**
 * @param {string} ruta - ruta relativa a API_URL, ej. "/auth/login".
 * @param {object} [opciones]
 * @param {string} [opciones.metodo="GET"]
 * @param {object} [opciones.cuerpo] - se envía como JSON.
 * @param {FormData} [opciones.formData] - envío de archivos (multipart); el navegador
 *        pone el Content-Type con su separador, por eso no se fija a mano.
 * @param {boolean} [opciones.autenticada=true] - si false, no envía el token.
 */
export async function apiFetch(
  ruta,
  { metodo = "GET", cuerpo, formData, autenticada = true } = {}
) {
  const cabeceras = { Accept: "application/json" };
  const token = autenticada ? obtenerToken() : null;

  if (cuerpo !== undefined) cabeceras["Content-Type"] = "application/json";
  if (token) cabeceras.Authorization = `Bearer ${token}`;

  let respuesta;
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, {
      method: metodo,
      headers: cabeceras,
      body: formData ?? (cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined),
    });
  } catch {
    // fetch solo lanza error si no hubo respuesta: servidor apagado, URL
    // equivocada o bloqueo de CORS (el navegador descarta la respuesta).
    throw new ApiError(
      "No se pudo conectar con el servidor. Verifica que el backend esté encendido."
    );
  }

  if (respuesta.status === 204) return null;

  let datos = null;
  try {
    datos = await respuesta.json();
  } catch {
    datos = null;
  }

  if (!respuesta.ok) {
    // 401 con token enviado = la sesión ya no es válida.
    if (respuesta.status === 401 && token) {
      borrarToken();
      alSesionInvalida?.();
    }
    throw new ApiError(extraerMensaje(respuesta.status, datos), respuesta.status);
  }

  return datos;
}

/**
 * Sube un archivo (imagen) al backend. Ej.: apiSubirArchivo("/productos/5/imagen", archivo).
 */
export async function apiSubirArchivo(ruta, archivo, { campo = "archivo", metodo = "POST" } = {}) {
  const formData = new FormData();
  formData.append(campo, archivo);
  const resultado = await apiFetch(ruta, { metodo, formData });
  notificarCambioDeRuta(ruta); // la imagen nueva se ve de inmediato en las pantallas
  return resultado;
}

/**
 * Descarga un archivo generado por el backend (PDF, Excel...) y lo guarda en el equipo.
 * Devuelve el nombre del archivo descargado.
 */
export async function apiDescargar(ruta, { nombreRespaldo = "descarga" } = {}) {
  const token = obtenerToken();
  let respuesta;
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  } catch {
    throw new ApiError("No se pudo conectar con el servidor. Verifica que el backend esté encendido.");
  }

  if (!respuesta.ok) {
    let datos = null;
    try {
      datos = await respuesta.json();
    } catch {
      datos = null;
    }
    if (respuesta.status === 401 && token) {
      borrarToken();
      alSesionInvalida?.();
    }
    throw new ApiError(extraerMensaje(respuesta.status, datos), respuesta.status);
  }

  const disposicion = respuesta.headers.get("Content-Disposition") || "";
  const nombre = /filename="?([^";]+)"?/i.exec(disposicion)?.[1] || nombreRespaldo;

  const blob = await respuesta.blob();
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombre;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  // Un informe generado queda en el historial de reportes: se refresca al instante.
  if (ruta.startsWith("/reportes")) notificarCambioDeRuta("/reportes");
  return nombre;
}
