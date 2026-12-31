const { ErrorApi } = require('../errores');

// Verifica el token de Firebase y asigna el rol según las listas del entorno.
// Una cuenta que no esté en las listas queda fuera, aunque el token sea válido.
function autenticar({ verificarToken, administradores, vendedores }) {
  return async (req, _res, next) => {
    const [tipo, token] = (req.get('authorization') || '').split(' ');
    if (tipo !== 'Bearer' || !token) return next(new ErrorApi(401, 'SIN_TOKEN', 'Debes iniciar sesión.'));
    let datos;
    try {
      datos = await verificarToken(token);
    } catch {
      return next(new ErrorApi(401, 'TOKEN_INVALIDO', 'La sesión no es válida o ya venció.'));
    }
    const correo = (datos.email || '').toLowerCase();
    const rol = administradores.includes(correo) ? 'administrador' : vendedores.includes(correo) ? 'vendedor' : null;
    if (!rol) return next(new ErrorApi(403, 'SIN_PERMISO', 'Tu cuenta no tiene acceso a este inventario.'));
    req.usuario = { uid: datos.uid, correo, rol };
    next();
  };
}
const soloAdministrador = (req, _res, next) =>
  next(req.usuario.rol === 'administrador' ? undefined : new ErrorApi(403, 'SIN_PERMISO', 'Solo un administrador puede hacer esto.'));

module.exports = { autenticar, soloAdministrador };
