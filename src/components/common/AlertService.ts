import Swal from 'sweetalert2';


export class AlertService {
  /**
    * Alerta de éxito
   */
  static success(title: string, message?: string, timer?: number) {
    return Swal.fire({
      icon: 'success',
      title: title,
      text: message,
      timer: timer || 2000,
      showConfirmButton: timer ? false : true,
      confirmButtonColor: '#28a745',
      timerProgressBar: true,
    });
  }

  /**
    * Alerta de error
   */
  static error(title: string, message?: string) {
    return Swal.fire({
      icon: 'error',
      title: title,
      text: message || 'Ha ocurrido un error inesperado',
      confirmButtonColor: '#dc3545',
      confirmButtonText: 'Cerrar',
    });
  }

  /**
    * Alerta de confirmación
   */
  static async confirm(
    title: string,
    message?: string,
    confirmText: string = 'Sí, confirmar',
    cancelText: string = 'Cancelar'
  ): Promise<boolean> {
    const result = await Swal.fire({
      icon: 'warning',
      title: title,
      text: message,
      showCancelButton: true,
      confirmButtonColor: '#dc3545',
      cancelButtonColor: '#6c757d',
      confirmButtonText: confirmText,
      cancelButtonText: cancelText,
      reverseButtons: true,
    });

    return result.isConfirmed;
  }

  /**
    * Alerta informativa
   */
  static info(title: string, message?: string) {
    return Swal.fire({
      icon: 'info',
      title: title,
      text: message,
      confirmButtonColor: '#17a2b8',
      confirmButtonText: 'Entendido',
    });
  }

  /**
    * Alerta de advertencia
   */
  static warning(title: string, message?: string) {
    return Swal.fire({
      icon: 'warning',
      title: title,
      text: message,
      confirmButtonColor: '#ffc107',
      confirmButtonText: 'Entendido',
    });
  }
}
