import { useMemo, useState, useEffect } from "react";
import Swal from "sweetalert2";
import ClienteLayout from "../../components/ClienteLayout";
import { db } from "../../api/db";
import { useAuth } from "../../context/AuthContext";
import { useRealtimeTable } from "../../hooks/useRealtimeTable";

// Importación de Imágenes de Evidencia (Heredadas de Archivo B)
import amoladora from "../../assets/img/AmoladoraesEsmeril.jpeg";
import cajaHerramientas from "../../assets/img/Caja de Herramientas Grande.jpg";
import herramientas from "../../assets/img/herramientas.jpeg";
import kitHerramientas from "../../assets/img/Kit herramientas.jpeg";
import pulidora from "../../assets/img/Pulidora.jpeg";
import pulidora2 from "../../assets/img/Pulidora2.jpeg";
import setBrocas from "../../assets/img/Setbrocas.jpg";
import taladroElectrico from "../../assets/img/Taladro Electrico.webp";
import taladroInalambrico from "../../assets/img/TaladroInalambrico20V.jpg";

const IMAGENES_EVIDENCIA = [
  { nombre: "AmoladoraesEsmeril.jpeg", src: amoladora, label: "Amoladora / Esmeril" },
  { nombre: "Caja de Herramientas Grande.jpg", src: cajaHerramientas, label: "Caja de Herramientas" },
  { nombre: "herramientas.jpeg", src: herramientas, label: "Herramientas Varias" },
  { nombre: "Kit herramientas.jpeg", src: kitHerramientas, label: "Kit de Herramientas" },
  { nombre: "Pulidora.jpeg", src: pulidora, label: "Pulidora Principal" },
  { nombre: "Pulidora2.jpeg", src: pulidora2, label: "Pulidora Secundaria" },
  { nombre: "Setbrocas.jpg", src: setBrocas, label: "Set de Brocas" },
  { nombre: "Taladro Electrico.webp", src: taladroElectrico, label: "Taladro Eléctrico" },
  { nombre: "TaladroInalambrico20V.jpg", src: taladroInalambrico, label: "Taladro Inalámbrico 20V" },
];

const getSrcByNombre = (nombre) => IMAGENES_EVIDENCIA.find((i) => i.nombre === nombre)?.src;

const ESTADO_CFG = {
  pendiente: { tono: "warn", icon: "fa-solid fa-clock-rotate-left", pillIcon: "fa-solid fa-circle-notch fa-spin", titulo: "Solicitud pendiente", estadoTexto: "Pendiente" },
  en_revision: { tono: "info", icon: "fa-solid fa-clock-rotate-left", pillIcon: "fa-solid fa-circle-notch fa-spin", titulo: "Estado de reclamación", estadoTexto: "En revisión" },
  aprobada: { tono: "ok", icon: "fa-regular fa-square-check", pillIcon: "fa-solid fa-check", titulo: "Reclamación aprobada", estadoTexto: "Aprobada" },
  rechazada: { tono: "bad", icon: "fa-regular fa-circle-xmark", pillIcon: "fa-solid fa-xmark", titulo: "Reclamación rechazada", estadoTexto: "Rechazada" },
  cancelada: { tono: "bad", icon: "fa-solid fa-ban", pillIcon: "fa-solid fa-xmark", titulo: "Reclamación cancelada", estadoTexto: "Cancelada" },
};

const TABS = [
  ["todos", "Todos"],
  ["pendiente", "Pendientes"],
  ["en_revision", "En revisión"],
  ["aprobada", "Aprobados"],
  ["rechazada", "Rechazados"],
];

const TIPOS_FALLA = ["Fallo de Fábrica", "Producto Defectuoso", "Avería en Transporte", "Faltan piezas"];

export default function D_garantiasCliente() {
  const { usuario, perfil } = useAuth();

  // Conexiones en tiempo real Supabase (Rutas intactas del Archivo A)
  const { datos: garantias, cargando, error } = useRealtimeTable("garantias", {
    orderBy: "fecha",
    ascending: false,
  });
  const { datos: pedidos } = useRealtimeTable("ordenes_compra", { orderBy: "fecha", ascending: false });

  // Filtros y búsquedas
  const [filtro, setFiltro] = useState("todos");
  const [busqueda, setBusqueda] = useState("");

  // Control de Modales
  const [modalNueva, setModalNueva] = useState(false);
  const [modalDetalle, setModalDetalle] = useState(false);
  const [modalEdicion, setModalEdicion] = useState(false);

  // Garantía seleccionada
  const [garantiaSel, setGarantiaSel] = useState(null);

  // Estados Formulario de Radicación y Edición
  const [pedidoId, setPedidoId] = useState("");
  const [pedidoSel, setPedidoSel] = useState(null);
  const [tipoReclamo, setTipoReclamo] = useState("");
  const [motivo, setMotivo] = useState("");
  const [observacion, setObservacion] = useState("");
  const [imagenSel, setImagenSel] = useState("");
  const [enviando, setEnviando] = useState(false);

  // Filtrado de lista de garantías
  const filtradas = useMemo(() => {
    return garantias.filter((g) => {
      if (g.estado === "cancelada") return false;
      const okEstado = filtro === "todos" || g.estado === filtro;
      const q = busqueda.toLowerCase();
      const okBusq =
        (g.numero_orden || "").toLowerCase().includes(q) ||
        (g.producto || "").toLowerCase().includes(q);
      return okEstado && okBusq;
    });
  }, [garantias, filtro, busqueda]);

  // Manejadores de Modal Detalle
  const abrirDetalle = (g) => {
    setGarantiaSel(g);
    setModalDetalle(true);
  };
  const cerrarDetalle = () => {
    setModalDetalle(false);
    setGarantiaSel(null);
  };

  // Manejadores de Radicación (Crear CRUD)
  const abrirNueva = () => {
    setPedidoId("");
    setPedidoSel(null);
    setTipoReclamo("");
    setMotivo("");
    setObservacion("");
    setImagenSel("");
    setModalNueva(true);
  };

  const seleccionarPedido = (id) => {
    setPedidoId(id);
    const p = pedidos.find((item) => String(item.id) === String(id));
    setPedidoSel(p || null);
  };

  const radicar = async (e) => {
    e.preventDefault();
    if (!pedidoSel) {
      Swal.fire({ title: "Selecciona un pedido válido", icon: "warning", confirmButtonColor: "#E8600C" });
      return;
    }

    setEnviando(true);
    const fechaAhora = new Date().toISOString();
    const clienteNombre = perfil?.nombre ? `${perfil.nombre} ${perfil.apellido || ""}`.trim() : usuario?.email || "Cliente";

    const obsInicial = {
      id: `obs-${Date.now()}`,
      texto: observacion.trim() || "Solicitud registrada por el cliente.",
      autor: "Cliente",
      fecha: fechaAhora,
    };

    const bitInicial = {
      id: `bit-${Date.now()}`,
      accion: "Creación de Solicitud",
      estado: "pendiente",
      fecha: fechaAhora,
      detalle: "Solicitud radicada en el portal del cliente.",
    };

    try {
      // API: POST /garantias  ->  backend/app/api/v1/garantias.py
      const { error: errorInsert } = await db.from("garantias").insert({
        orden_id: pedidoSel.id,
        numero_orden: pedidoSel.codigo || `ORD-${pedidoSel.id}`,
        cliente_id: usuario?.id,
        cliente_nombre: clienteNombre,
        cliente_destino: clienteNombre,
        producto: pedidoSel.producto_nombre,
        motivo: `${tipoReclamo}: ${motivo}`,
        observacion: observacion.trim(),
        imagen_nombre: imagenSel,
        estado: "pendiente",
        fecha: fechaAhora,
        observaciones: [obsInicial],
        bitacora: [bitInicial],
      });

      if (errorInsert) throw errorInsert;

      Swal.fire({
        title: "Solicitud radicada",
        text: "Tu solicitud de garantía fue enviada correctamente. Te avisaremos cuando el equipo la revise.",
        icon: "success",
        confirmButtonColor: "#E8600C",
      });

      setModalNueva(false);
    } catch (err) {
      Swal.fire({
        title: "No se pudo radicar la solicitud",
        text: err.message,
        icon: "error",
        confirmButtonColor: "#E8600C",
      });
    } finally {
      setEnviando(false);
    }
  };

  // Manejadores de Edición (Update CRUD)
  const abrirEdicion = (g) => {
    setGarantiaSel(g);
    setMotivo(g.motivo || "");
    setObservacion(g.observacion || "");
    setImagenSel(g.imagen_nombre || "");
    setModalEdicion(true);
  };

  const guardarEdicion = async (e) => {
    e.preventDefault();
    if (!garantiaSel) return;

    setEnviando(true);
    const fechaAhora = new Date().toISOString();

    const nuevasObs = [...(garantiaSel.observaciones || [])];
    if (observacion.trim()) {
      nuevasObs.push({
        id: `obs-${Date.now()}`,
        texto: observacion.trim(),
        autor: "Cliente",
        fecha: fechaAhora,
      });
    }

    const nuevaBitacora = [
      ...(garantiaSel.bitacora || []),
      {
        id: `bit-${Date.now()}`,
        accion: "Actualización de Solicitud",
        estado: garantiaSel.estado,
        fecha: fechaAhora,
        detalle: "El cliente actualizó la información de la solicitud.",
      },
    ];

    try {
      // API: PATCH /garantias/{id}  ->  backend/app/api/v1/garantias.py
      const { error: errorUpdate } = await db
        .from("garantias")
        .update({
          motivo,
          observacion: observacion.trim(),
          imagen_nombre: imagenSel,
          observaciones: nuevasObs,
          bitacora: nuevaBitacora,
        })
        .eq("id", garantiaSel.id);

      if (errorUpdate) throw errorUpdate;

      Swal.fire({
        title: "Garantía actualizada",
        text: "Los cambios han sido guardados exitosamente.",
        icon: "success",
        confirmButtonColor: "#E8600C",
      });

      setModalEdicion(false);
      setGarantiaSel(null);
    } catch (err) {
      Swal.fire({
        title: "Error al actualizar",
        text: err.message,
        icon: "error",
        confirmButtonColor: "#E8600C",
      });
    } finally {
      setEnviando(false);
    }
  };

  // Manejador de Cancelación (Delete / Status Change CRUD)
  const cancelarSolicitud = async (g) => {
    const res = await Swal.fire({
      title: "¿Cancelar solicitud?",
      text: `¿Estás seguro de cancelar la solicitud para la orden #${g.numero_orden}?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#6c757d",
      confirmButtonText: "Sí, cancelar",
      cancelButtonText: "Regresar",
    });

    if (res.isConfirmed) {
      const fechaAhora = new Date().toISOString();
      const nuevaBitacora = [
        ...(g.bitacora || []),
        {
          id: `bit-${Date.now()}`,
          accion: "Cancelación de Solicitud",
          estado: "cancelada",
          fecha: fechaAhora,
          detalle: "El cliente canceló la solicitud de garantía.",
        },
      ];

      try {
        // API: PATCH /garantias/{id}  ->  backend/app/api/v1/garantias.py
        const { error: errorPatch } = await db
          .from("garantias")
          .update({
            estado: "cancelada",
            bitacora: nuevaBitacora,
          })
          .eq("id", g.id);

        if (errorPatch) throw errorPatch;

        Swal.fire({
          title: "Solicitud cancelada",
          text: "La solicitud fue cancelada correctamente.",
          icon: "success",
          confirmButtonColor: "#E8600C",
        });
      } catch (err) {
        Swal.fire({
          title: "Error al cancelar",
          text: err.message,
          icon: "error",
          confirmButtonColor: "#E8600C",
        });
      }
    }
  };

  const hayModal = modalNueva || modalDetalle || modalEdicion;

  // Esc cierra el modal abierto, igual que en los demás modales del aplicativo
  useEffect(() => {
    if (!hayModal) return undefined;
    const alPresionar = (e) => {
      if (e.key !== "Escape") return;
      setModalNueva(false);
      setModalEdicion(false);
      setModalDetalle(false);
    };
    document.addEventListener("keydown", alPresionar);
    return () => document.removeEventListener("keydown", alPresionar);
  }, [hayModal]);

  const cerrarNueva = () => setModalNueva(false);
  const cerrarEdicion = () => setModalEdicion(false);

  const selectorEvidencia = (
    <div className="cp-evidencias">
      {IMAGENES_EVIDENCIA.map((img) => (
        <button
          type="button"
          key={img.nombre}
          onClick={() => setImagenSel(img.nombre)}
          className={`cp-evidencia ${imagenSel === img.nombre ? "is-sel" : ""}`}
          title={img.label}
        >
          <img src={img.src} alt={img.label} />
          <span>{img.label}</span>
        </button>
      ))}
    </div>
  );

  const cabeceraModal = (icono, titulo, alCerrar) => (
    <div className="cp-modal__head">
      <h5><i className={icono}></i>{titulo}</h5>
      <button type="button" className="cp-modal__close" onClick={alCerrar} aria-label="Cerrar">✕</button>
    </div>
  );

  const cfgSel = ESTADO_CFG[garantiaSel?.estado] || ESTADO_CFG.pendiente;

  return (
    <ClienteLayout activo="garantias">
      <div className="cp-toolbar">
        <h1 className="cp-title"><i className="fa-solid fa-shield"></i>Garantías</h1>

        <div className="cp-search">
          <input
            type="text"
            className="form-control"
            placeholder="Buscar por código o producto..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
          <button
            type="button"
            className="cp-btn cp-btn--primary"
            onClick={abrirNueva}
            disabled={pedidos.length === 0}
            title={pedidos.length === 0 ? "Necesitas al menos un pedido para radicar una garantía" : undefined}
          >
            <i className="fa-solid fa-plus"></i>Radicar garantía
          </button>
        </div>
      </div>

      {error && <div className="alert alert-danger">No se pudieron cargar las garantías: {error}</div>}

      <div className="cp-tabs">
        {TABS.map(([valor, texto]) => (
          <button
            type="button"
            key={valor}
            className={`cp-tab ${filtro === valor ? "is-active" : ""}`}
            onClick={() => setFiltro(valor)}
          >
            {texto}
          </button>
        ))}
      </div>

      {cargando ? (
        <p className="cp-empty">Cargando tus garantías…</p>
      ) : filtradas.length === 0 ? (
        <div className="cp-empty"><i className="bi bi-shield-check"></i>No se encontraron garantías.</div>
      ) : (
        <div className="cp-lista">
          {filtradas.map((g) => {
            const cfg = ESTADO_CFG[g.estado] || ESTADO_CFG.pendiente;
            return (
              <article key={g.id} className={`cp-card cp-tone--${cfg.tono}`}>
                <div className="cp-card__head">
                  <h2 className="cp-card__title"><i className={cfg.icon}></i>{cfg.titulo}</h2>
                  <span className="cp-pill"><i className={cfg.pillIcon}></i>{cfg.estadoTexto}</span>
                </div>

                <div className="cp-card__body">
                  <div className="cp-item">
                    <div>
                      <h6>{g.producto}</h6>
                      <small>Orden {g.numero_orden} · {g.fecha ? new Date(g.fecha).toLocaleDateString("es-CO") : "—"}</small>
                    </div>
                  </div>

                  <div className="cp-acciones">
                    <button type="button" className="cp-btn cp-btn--primary" onClick={() => abrirDetalle(g)}>
                      Ver detalle
                    </button>
                    {g.estado === "pendiente" && (
                      <>
                        <button type="button" className="cp-btn cp-btn--ghost cp-btn--icon" onClick={() => abrirEdicion(g)} title="Editar solicitud">
                          <i className="fa-solid fa-pen"></i>
                        </button>
                        <button type="button" className="cp-btn cp-btn--danger cp-btn--icon" onClick={() => cancelarSolicitud(g)} title="Cancelar solicitud">
                          <i className="fa-solid fa-trash"></i>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* ── MODAL NUEVA GARANTÍA ── */}
      {modalNueva && (
        <div className="cp-modal-overlay" onClick={cerrarNueva}>
          <div className="cp-modal" onClick={(e) => e.stopPropagation()}>
            {cabeceraModal("bi bi-shield-plus", "Radicar solicitud de garantía", cerrarNueva)}
            <form onSubmit={radicar} style={{ display: "contents" }}>
              <div className="cp-modal__body">
                <div className="cp-form">
                  <div>
                    <label htmlFor="cp-pedido" className="cp-label">Número de compra / producto *</label>
                    <select className="form-select" id="cp-pedido" value={pedidoId} onChange={(e) => seleccionarPedido(e.target.value)} required>
                      <option value="">Selecciona un pedido...</option>
                      {pedidos.map((p) => (
                        <option key={p.id} value={p.id}>{p.codigo || `ORD-${p.id}`} – {p.producto_nombre}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="cp-tipo" className="cp-label">Tipo de reclamación *</label>
                    <select className="form-select" id="cp-tipo" value={tipoReclamo} onChange={(e) => setTipoReclamo(e.target.value)} required>
                      <option value="">Selecciona la falla...</option>
                      {TIPOS_FALLA.map((tf) => <option key={tf} value={tf}>{tf}</option>)}
                    </select>
                  </div>

                  <div className="cp-form__full">
                    <label htmlFor="cp-motivo" className="cp-label">Descripción de la falla *</label>
                    <textarea className="form-control" id="cp-motivo" rows="3" placeholder="Describe el problema detectado..." value={motivo} onChange={(e) => setMotivo(e.target.value)} required />
                  </div>

                  <div className="cp-form__full">
                    <label htmlFor="cp-obs" className="cp-label">Observación inicial (opcional)</label>
                    <textarea className="form-control" id="cp-obs" rows="2" placeholder="Añade algún detalle o instrucción particular..." value={observacion} onChange={(e) => setObservacion(e.target.value)} />
                  </div>

                  <div className="cp-form__full">
                    <span className="cp-label">Imagen de evidencia</span>
                    {selectorEvidencia}
                  </div>
                </div>
              </div>

              <div className="cp-modal__foot">
                <button type="button" className="cp-btn cp-btn--ghost" onClick={cerrarNueva}>Cancelar</button>
                <button type="submit" className="cp-btn cp-btn--primary" disabled={enviando}>
                  <i className="fa-solid fa-paper-plane"></i>{enviando ? "Enviando…" : "Radicar solicitud"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL DETALLE ── */}
      {modalDetalle && garantiaSel && (
        <div className="cp-modal-overlay" onClick={cerrarDetalle}>
          <div className={`cp-modal cp-modal--sm cp-tone--${cfgSel.tono}`} onClick={(e) => e.stopPropagation()}>
            {cabeceraModal("bi bi-info-circle", `Detalle de garantía ${garantiaSel.numero_orden}`, cerrarDetalle)}

            <div className="cp-modal__body">
              <div className="cp-bloque">
                <div className="cp-bloque__head"><i className="fa-solid fa-list-check"></i>Resumen de reclamación</div>
                <div className="cp-bloque__body">
                  <p><strong>{garantiaSel.producto}</strong></p>
                  <p className="cp-nota">{garantiaSel.motivo}</p>
                </div>
              </div>

              {garantiaSel.imagen_nombre && (
                <div className="cp-bloque">
                  <div className="cp-bloque__head"><i className="fa-solid fa-image"></i>Evidencia adjunta</div>
                  <div className="cp-bloque__body text-center">
                    {getSrcByNombre(garantiaSel.imagen_nombre) ? (
                      <img src={getSrcByNombre(garantiaSel.imagen_nombre)} alt="Evidencia" />
                    ) : (
                      <span className="cp-nota">Evidencia: {garantiaSel.imagen_nombre}</span>
                    )}
                  </div>
                </div>
              )}

              <div className="cp-bloque">
                <div className="cp-bloque__head"><i className="fa-solid fa-comment-dots"></i>Observaciones del equipo técnico</div>
                <div className="cp-bloque__body">
                  <p className="cp-nota">{garantiaSel.observacion || "Tu solicitud aún no tiene observaciones registradas."}</p>
                </div>
              </div>

              {garantiaSel.bitacora?.length > 0 && (
                <div className="cp-bloque">
                  <div className="cp-bloque__head"><i className="fa-solid fa-clock-rotate-left"></i>Historial de la solicitud</div>
                  <ul className="cp-historial">
                    {garantiaSel.bitacora.map((b, idx) => (
                      <li key={b.id || idx}>
                        <div className="cp-historial__fila">
                          <span>{b.accion}</span>
                          <span>{b.fecha ? new Date(b.fecha).toLocaleString("es-CO") : "—"}</span>
                        </div>
                        <span className="cp-nota">{b.detalle || b.observacion}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="cp-modal__foot">
              <button type="button" className="cp-btn cp-btn--ghost" onClick={cerrarDetalle}>Cerrar</button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL EDICIÓN ── */}
      {modalEdicion && garantiaSel && (
        <div className="cp-modal-overlay" onClick={cerrarEdicion}>
          <div className="cp-modal" onClick={(e) => e.stopPropagation()}>
            {cabeceraModal("bi bi-pencil-square", `Editar solicitud #${garantiaSel.numero_orden}`, cerrarEdicion)}
            <form onSubmit={guardarEdicion} style={{ display: "contents" }}>
              <div className="cp-modal__body">
                <div>
                  <label htmlFor="cp-edit-motivo" className="cp-label">Motivo del reclamo *</label>
                  <textarea className="form-control" id="cp-edit-motivo" rows="3" value={motivo} onChange={(e) => setMotivo(e.target.value)} required />
                </div>
                <div>
                  <label htmlFor="cp-edit-obs" className="cp-label">Agregar observación</label>
                  <textarea className="form-control" id="cp-edit-obs" rows="2" value={observacion} onChange={(e) => setObservacion(e.target.value)} />
                </div>
                <div>
                  <span className="cp-label">Cambiar imagen de evidencia</span>
                  {selectorEvidencia}
                </div>
              </div>

              <div className="cp-modal__foot">
                <button type="button" className="cp-btn cp-btn--ghost" onClick={cerrarEdicion}>Cancelar</button>
                <button type="submit" className="cp-btn cp-btn--primary" disabled={enviando}>
                  {enviando ? "Guardando…" : "Guardar cambios"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </ClienteLayout>
  );
}
