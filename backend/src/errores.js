class ErrorApi extends Error {
  constructor(estado, codigo, mensaje, detalles) {
    super(mensaje);
    this.estado = estado;
    this.codigo = codigo;
    this.detalles = detalles;
  }
}
const noEncontrado = (que) => new ErrorApi(404, 'NO_ENCONTRADO', `${que} no existe.`);
const conflicto = (mensaje) => new ErrorApi(409, 'CONFLICTO', mensaje);
module.exports = { ErrorApi, noEncontrado, conflicto };
