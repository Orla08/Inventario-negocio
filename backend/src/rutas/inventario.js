const { Router } = require('express');
const esquemas = require('../esquemas');
const { ErrorApi } = require('../errores');
const { soloAdministrador } = require('../intermedios/seguridad');

const validar = (esquema) => (req, _res, next) => {
  const r = esquema.safeParse(req.body ?? {});
  if (!r.success) {
    const detalles = r.error.issues.map((i) => ({ campo: i.path.join('.') || i.keys?.join(', ') || 'cuerpo', mensaje: i.message }));
    return next(new ErrorApi(400, 'DATOS_INVALIDOS', 'Hay datos inválidos.', detalles));
  }
  req.datos = r.data;
  next();
};
// El campo "clave" es interno (sirve para comparar nombres sin tildes).
const publica = ({ clave, ...c }) => c;

module.exports = function rutasInventario(s) {
  const r = Router();
  r.param('id', (_req, _res, next, id) =>
    next(/^[A-Za-z0-9-]{1,60}$/.test(id) ? undefined : new ErrorApi(400, 'DATOS_INVALIDOS', 'El identificador no es válido.')));

  r.get('/perfil', (req, res) => res.json({ correo: req.usuario.correo, rol: req.usuario.rol }));
  r.get('/resumen', async (_req, res) => res.json(await s.resumen()));

  r.get('/categorias', async (_req, res) => res.json((await s.listarCategorias()).map(publica)));
  r.get('/categorias/:id', async (req, res) => res.json(publica(await s.obtenerCategoria(req.params.id))));
  r.post('/categorias', soloAdministrador, validar(esquemas.categoria), async (req, res) => {
    const c = await s.crearCategoria(req.datos);
    res.status(201).location(`/api/categorias/${c.id}`).json(publica(c));
  });
  r.put('/categorias/:id', soloAdministrador, validar(esquemas.categoria), async (req, res) =>
    res.json(publica(await s.actualizarCategoria(req.params.id, req.datos))));
  r.delete('/categorias/:id', soloAdministrador, async (req, res) => {
    await s.eliminarCategoria(req.params.id);
    res.status(204).end();
  });

  r.get('/productos', async (req, res) => {
    const texto = (v) => (typeof v === 'string' && v ? v : undefined);
    res.json(await s.listarProductos({
      q: texto(req.query.q), categoriaId: texto(req.query.categoriaId), bajoStock: req.query.bajoStock === 'true',
    }));
  });
  r.get('/productos/:id', async (req, res) => res.json(await s.obtenerProducto(req.params.id)));
  r.post('/productos', soloAdministrador, validar(esquemas.productoCrear), async (req, res) => {
    const p = await s.crearProducto(req.datos, req.usuario);
    res.status(201).location(`/api/productos/${p.id}`).json(p);
  });
  r.put('/productos/:id', soloAdministrador, validar(esquemas.productoEditar), async (req, res) =>
    res.json(await s.actualizarProducto(req.params.id, req.datos)));
  r.delete('/productos/:id', soloAdministrador, async (req, res) => {
    await s.eliminarProducto(req.params.id);
    res.status(204).end();
  });

  r.get('/productos/:id/movimientos', async (req, res) => res.json(await s.movimientosDeProducto(req.params.id)));
  r.post('/productos/:id/movimientos', validar(esquemas.movimiento), async (req, res) =>
    res.status(201).json(await s.registrarMovimiento(req.params.id, req.datos, req.usuario)));
  r.get('/movimientos', async (_req, res) => res.json(await s.listarMovimientos()));
  return r;
};
