import { useEffect, useRef, useState } from "react";
import "../assets/css/selector-imagen.css";

/**
 * Selector de imagen con vista previa, arrastrar y soltar y validación (JPG, PNG o WebP, máx. 5 MB).
 * Solo elige el archivo: la subida a Cloudinary la hace la pantalla que lo usa, justo después de guardar
 * (POST /productos/{id}/imagen o POST /garantias/{id}/evidencia).
 *
 * Props: archivo (File|null), alCambiar(File|null), urlActual (imagen ya guardada), etiqueta, ayuda.
 */
const TIPOS = ["image/jpeg", "image/png", "image/webp"];
const MAX_MB = 5;

export default function SelectorImagen({ archivo, alCambiar, urlActual, etiqueta = "Imagen", ayuda }) {
  const entrada = useRef(null);
  const [vista, setVista] = useState(null);
  const [arrastrando, setArrastrando] = useState(false);
  const [error, setError] = useState("");

  // Vista previa del archivo elegido (se libera al cambiar para no gastar memoria).
  useEffect(() => {
    if (!archivo) {
      setVista(null);
      return undefined;
    }
    const url = URL.createObjectURL(archivo);
    setVista(url);
    return () => URL.revokeObjectURL(url);
  }, [archivo]);

  const elegir = (file) => {
    setError("");
    if (!file) return;
    if (!TIPOS.includes(file.type)) {
      setError("Usa una imagen JPG, PNG o WebP.");
      return;
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      setError(`La imagen supera el máximo de ${MAX_MB} MB.`);
      return;
    }
    alCambiar(file);
  };

  const mostrada = vista || urlActual;

  return (
    <div className="si">
      <span className="si__etiqueta">{etiqueta}</span>
      <div
        className={`si__zona${arrastrando ? " si__zona--activa" : ""}${mostrada ? " si__zona--con-imagen" : ""}`}
        onClick={() => entrada.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setArrastrando(true); }}
        onDragLeave={() => setArrastrando(false)}
        onDrop={(e) => { e.preventDefault(); setArrastrando(false); elegir(e.dataTransfer.files?.[0]); }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && entrada.current?.click()}
      >
        {mostrada ? (
          <img src={mostrada} alt="Vista previa" className="si__imagen" />
        ) : (
          <div className="si__vacio">
            <i className="bi bi-cloud-arrow-up"></i>
            <strong>Arrastra una imagen o haz clic</strong>
            <small>JPG, PNG o WebP · máx. {MAX_MB} MB</small>
          </div>
        )}
        <input
          ref={entrada}
          type="file"
          accept={TIPOS.join(",")}
          hidden
          onChange={(e) => { elegir(e.target.files?.[0]); e.target.value = ""; }}
        />
      </div>

      <div className="si__pie">
        {archivo ? (
          <>
            <span className="si__nombre" title={archivo.name}><i className="bi bi-image"></i> {archivo.name}</span>
            <button type="button" className="si__quitar" onClick={() => { setError(""); alCambiar(null); }}>Quitar</button>
          </>
        ) : (
          <small className="si__ayuda">{ayuda || (urlActual ? "Haz clic para reemplazarla." : "Opcional.")}</small>
        )}
      </div>
      {error && <p className="si__error"><i className="bi bi-exclamation-circle"></i> {error}</p>}
    </div>
  );
}
