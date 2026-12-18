// Error de negocio: lleva el código HTTP y un mensaje que sí puede ver el usuario.
export class ErrorNegocio extends Error {
  constructor(estado, mensaje, detalles = []) {
    super(mensaje);
    this.estado = estado;
    this.detalles = detalles;
  }
}
