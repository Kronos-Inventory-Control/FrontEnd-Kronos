/**
 * Cerrar sesión · pide confirmación, cierra la sesión en el backend y lleva al inicio.
 */
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import { useAuth } from "../context/AuthContext";

export default function useCerrarSesion() {
  const navigate = useNavigate();
  const { cerrarSesion } = useAuth();

  return (evento) => {
    evento?.preventDefault?.();

    Swal.fire({
      title: "¿Cerrar sesión?",
      text: "¿Estás seguro de que deseas salir?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#E8600C",
      cancelButtonColor: "#6C7278",
      confirmButtonText: "Sí, cerrar sesión",
      cancelButtonText: "Cancelar",
    }).then(async (resultado) => {
      if (!resultado.isConfirmed) return;

      try {
        await cerrarSesion();
      } catch (error) {
        console.error("Error cerrando sesión:", error.message);
      }

      navigate("/", { replace: true });
    });
  };
}
