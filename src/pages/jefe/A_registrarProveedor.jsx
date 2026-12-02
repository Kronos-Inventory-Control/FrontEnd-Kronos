/**
 * Proveedores · el jefe registra, edita y activa/desactiva proveedores (no se eliminan). Usa /proveedores.
 */
import { useMemo, useState } from "react";
import { Modal } from "bootstrap";
import Swal from "sweetalert2";
import "../../assets/css/A_registrarPorveedor-jefe.css";
import { db } from "../../api/db";
import { cambiarActivoProveedorApi } from "../../api/inventarioApi";
import { useRealtimeTable } from "../../hooks/useRealtimeTable";


const REGISTROS_POR_PAGINA = 5;
const FORM_INICIAL = { nombre: "", nit: "", telefono: "", direccion: "", correo: "", tipo_producto: "", password: "" };
const MIN_PASSWORD = 12; // mismo mínimo que exige el backend

function A_registrarProveedor() {
  const { datos: proveedores, cargando, error } = useRealtimeTable("proveedores", {
    orderBy: "nombre",
    ascending: true,
  });

  const [busqueda, setBusqueda] = useState("");
  const [pagina, setPagina] = useState(1);
  const [form, setForm] = useState(FORM_INICIAL);
  const [editandoId, setEditandoId] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [verPassword, setVerPassword] = useState(false);

  const filtrados = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();
    if (!termino) return proveedores;
    return proveedores.filter((proveedor) =>
      Object.values(proveedor).join(" ").toLowerCase().includes(termino)
    );
  }, [proveedores, busqueda]);

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / REGISTROS_POR_PAGINA));
  const paginaSegura = Math.min(pagina, totalPaginas);
  const paginados = filtrados.slice(
    (paginaSegura - 1) * REGISTROS_POR_PAGINA,
    paginaSegura * REGISTROS_POR_PAGINA
  );

  const actualizarCampo = (campo) => (evento) => {
    setForm((actual) => ({ ...actual, [campo]: evento.target.value }));
  };

  const cerrarModal = () => {
    document.querySelector("#modalUsuario .btn-close")?.click();
  };

  const abrirNuevo = () => {
    setEditandoId(null);
    setForm(FORM_INICIAL);
    setVerPassword(false);
  };

  const abrirEdicion = (proveedor) => {
    setEditandoId(proveedor.id);
    setForm({
      nombre: proveedor.nombre || "",
      nit: proveedor.nit || "",
      telefono: proveedor.telefono || "",
      direccion: proveedor.direccion || "",
      correo: proveedor.correo || "",
      tipo_producto: proveedor.tipo_producto || "",
      password: "", // al editar no se toca la contraseña: solo el proveedor puede cambiarla
    });
    setVerPassword(false);
    const modalEl = document.getElementById("modalUsuario");
    Modal.getOrCreateInstance(modalEl).show();
  };

  const guardarProveedor = async (evento) => {
    evento.preventDefault();
    // La contraseña solo la define el jefe AL CREAR al proveedor (el backend la guarda cifrada, Argon2id).
    // Al editar nunca se envía: después solo el proveedor puede cambiarla (Mi perfil o login).
    const { password, ...resto } = form;
    const datos = editandoId ? resto : { ...resto, password };
    setGuardando(true);
    try {
      if (editandoId) {
        // API: PATCH /proveedores/{id}  ->  backend/app/api/v1/proveedores.py
        const { error: errorUpdate } = await db
          .from("proveedores")
          .update(datos)
          .eq("id", editandoId);
        if (errorUpdate) throw errorUpdate;

        Swal.fire({
          icon: "success",
          title: "Proveedor actualizado",
          text: `Los datos de "${form.nombre}" se guardaron correctamente.`,
          confirmButtonColor: "#E8600C",
        });
      } else {
        // API: POST /proveedores  ->  backend/app/api/v1/proveedores.py
        const { error: errorInsert } = await db.from("proveedores").insert({ ...datos, activo: true });
        if (errorInsert) throw errorInsert;

        Swal.fire({
          icon: "success",
          title: "Proveedor registrado",
          text: `"${form.nombre}" fue agregado correctamente.`,
          confirmButtonColor: "#E8600C",
        });
      }

      setForm(FORM_INICIAL);
      setEditandoId(null);
      cerrarModal();
    } catch (error) {
      Swal.fire({ icon: "error", title: "No se pudo guardar", text: error.message, confirmButtonColor: "#E8600C" });
    } finally {
      setGuardando(false);
    }
  };

  // Un proveedor no se elimina: se desactiva (no puede iniciar sesión) y se puede volver a activar.
  const cambiarActivoProveedor = (proveedor) => {
    const activar = proveedor.activo === false;
    Swal.fire({
      title: activar ? "¿Activar proveedor?" : "¿Desactivar proveedor?",
      text: activar
        ? "El proveedor podrá volver a iniciar sesión."
        : "No se elimina: conserva sus órdenes, pero no podrá iniciar sesión hasta que lo actives de nuevo.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#E8600C",
      cancelButtonColor: "#E8600C",
      confirmButtonText: activar ? "Sí, activar" : "Sí, desactivar",
      cancelButtonText: "No, cancelar",
    }).then(async (resultado) => {
      if (!resultado.isConfirmed) return;
      try {
        // API: PATCH /proveedores/{id}/activo  ->  backend/app/api/v1/proveedores.py
        await cambiarActivoProveedorApi(proveedor.id, activar);
        Swal.fire({
          icon: "success",
          title: activar ? "Proveedor activado" : "Proveedor desactivado",
          text: `El proveedor "${proveedor.nombre}" fue ${activar ? "activado" : "desactivado"} correctamente.`,
          confirmButtonColor: "#E8600C",
        });
      } catch (error) {
        Swal.fire({ icon: "error", title: "No se pudo cambiar el estado", text: error.message, confirmButtonColor: "#E8600C" });
      }
    });
  };

  return (
    <>
      <section className="panelTabla">
        <div className="cabecera-tabla">
          <div className="tituloProveedores">
            <h1><i className="bi bi-person-plus-fill"></i> Proveedores</h1>
            <p>Administra, actualiza y consulta el directorio de proveedores.</p>
          </div>
        </div>

        {error && <div className="alert alert-danger">No se pudo conectar con la tabla "proveedores": {error}</div>}

        <div className="buscarOrden">
          <i className="bi bi-search"></i>
          <input
            type="search"
            placeholder="Buscar proveedor..."
            value={busqueda}
            onChange={(evento) => {
              setBusqueda(evento.target.value);
              setPagina(1);
            }}
          />
        </div>

        <div className="btn-añadir">
          <button className="btn btn-guardarPv" data-bs-toggle="modal" data-bs-target="#modalUsuario" onClick={abrirNuevo}>
            <i className="bi bi-plus-lg"></i> Nuevo proveedor
          </button>
        </div>

        <div className="table-responsive">
          <table id="tablaProveedores" className="table align-middle tablaPersonalizada">
            <thead>
              <tr>
                <th>Nombre del proveedor</th>
                <th>NIT o Cédula</th>
                <th>Telefono</th>
                <th>Direccion</th>
                <th>Correo electronico</th>
                <th>Tipo de producto</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {cargando ? (
                <tr><td colSpan={7} className="text-center py-4">Cargando proveedores…</td></tr>
              ) : paginados.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center text-muted py-4">No se encontraron resultados</td>
                </tr>
              ) : (
                paginados.map((proveedor) => (
                  <tr key={proveedor.id} style={proveedor.activo === false ? { opacity: 0.6 } : undefined}>
                    <td>
                      {proveedor.nombre}
                      {proveedor.activo === false && <span className="badge bg-secondary ms-2">Desactivado</span>}
                    </td>
                    <td>{proveedor.nit}</td>
                    <td>{proveedor.telefono}</td>
                    <td>{proveedor.direccion}</td>
                    <td>{proveedor.correo}</td>
                    <td>{proveedor.tipo_producto}</td>
                    <td className="d-flex flex-column gap-2 align-items-center">
                      <button className="btn btn-sm btn-editar w-100" type="button" onClick={() => abrirEdicion(proveedor)}>
                        <i className="bi bi-pencil"></i>
                      </button>
                      <button
                        className="btn btn-sm btn-eliminar btnEliminar w-100"
                        type="button"
                        title={proveedor.activo === false ? "Activar proveedor" : "Desactivar proveedor"}
                        onClick={() => cambiarActivoProveedor(proveedor)}
                      >
                        <i className={`bi ${proveedor.activo === false ? "bi-check-circle" : "bi-slash-circle"}`}></i>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="tabla-paginacion">
          <button type="button" onClick={() => setPagina((p) => Math.max(1, p - 1))} disabled={paginaSegura === 1}>
            <i className="bi bi-chevron-left"></i>
          </button>
          {Array.from({ length: totalPaginas }, (_, indice) => indice + 1).map((numero) => (
            <button
              key={numero}
              type="button"
              className={numero === paginaSegura ? "activa" : ""}
              onClick={() => setPagina(numero)}
            >
              {numero}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
            disabled={paginaSegura === totalPaginas}
          >
            <i className="bi bi-chevron-right"></i>
          </button>
        </div>
      </section>

      <div className="modal fade" id="modalUsuario" tabIndex="-1">
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content modal-login">
            <div className="modal-header border-0">
              <h2 className="modal-tittle w-100 text-center">
                {editandoId ? "Editar proveedor" : "Nuevo proveedor"} <i className="bi bi-person-fill-add"></i>
              </h2>
              <button type="button" className="btn-close" data-bs-dismiss="modal"></button>
            </div>
            <div className="modal-body">
              <form id="formUsuario" onSubmit={guardarProveedor}>
                <input
                  type="text"
                  className="form-control mb-3"
                  placeholder="Nombre del proveedor"
                  required
                  value={form.nombre}
                  onChange={actualizarCampo("nombre")}
                />
                <input
                  type="text"
                  className="form-control mb-3"
                  placeholder="NIT o Cédula"
                  minLength={3}
                  maxLength={50}
                  required
                  value={form.nit}
                  onChange={actualizarCampo("nit")}
                />
                <input
                  type="text"
                  className="form-control mb-3"
                  placeholder="Telefono"
                  minLength={3}
                  maxLength={20}
                  required
                  value={form.telefono}
                  onChange={actualizarCampo("telefono")}
                />
                <input
                  type="text"
                  className="form-control mb-3"
                  placeholder="Direccion"
                  minLength={3}
                  maxLength={40}
                  required
                  value={form.direccion}
                  onChange={actualizarCampo("direccion")}
                />
                <input
                  type="email"
                  className="form-control mb-3"
                  placeholder="Correo electronico"
                  required
                  value={form.correo}
                  onChange={actualizarCampo("correo")}
                />
                <input
                  type="text"
                  className="form-control mb-3"
                  placeholder="Tipo de producto"
                  minLength={3}
                  maxLength={30}
                  required
                  value={form.tipo_producto}
                  onChange={actualizarCampo("tipo_producto")}
                />

                {editandoId ? (
                  <small className="d-block mb-3 text-muted">
                    <i className="bi bi-lock-fill me-1"></i>
                    La contraseña no se puede modificar desde aquí. Solo el proveedor puede cambiarla desde su perfil o en «Olvidé mi contraseña».
                  </small>
                ) : (
                  <>
                <div className="input-group mb-1">
                  <input
                    type={verPassword ? "text" : "password"}
                    className="form-control"
                    placeholder="Contraseña del proveedor"
                    minLength={MIN_PASSWORD}
                    maxLength={128}
                    required
                    autoComplete="new-password"
                    value={form.password}
                    onChange={actualizarCampo("password")}
                  />
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => setVerPassword((v) => !v)}
                    title={verPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                    aria-label={verPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                  >
                    <i className={`bi ${verPassword ? "bi-eye-slash" : "bi-eye"}`}></i>
                  </button>
                </div>
                <small className="d-block mb-3 text-muted">
                  {`Mínimo ${MIN_PASSWORD} caracteres. Se guarda cifrada y el proveedor entra con su correo y esta contraseña. Después solo él podrá cambiarla.`}
                </small>

                  </>
                )}

                <button type="submit" className="btn btn-guardarP w-100" disabled={guardando}>
                  {guardando ? "Guardando…" : editandoId ? "Actualizar Proveedor" : "Guardar Proveedor"}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default A_registrarProveedor;
