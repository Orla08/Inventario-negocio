const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const swaggerUi = require('swagger-ui-express');
const openapi = require('./openapi.json');
const { ErrorApi } = require('./errores');
const { autenticar } = require('./intermedios/seguridad');
const { crearServicioInventario } = require('./servicios/inventario');
const rutasInventario = require('./rutas/inventario');

function crearApp({ almacen, verificarToken, origenes, administradores, vendedores, limitePorMinuto = 300 }) {
  const app = express();
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(cors({ origin: origenes, methods: ['GET', 'POST', 'PUT', 'DELETE'], allowedHeaders: ['Content-Type', 'Authorization'] }));
  app.use(rateLimit({
    windowMs: 60_000, limit: limitePorMinuto, standardHeaders: 'draft-8', legacyHeaders: false,
    handler: (_req, _res, next) => next(new ErrorApi(429, 'DEMASIADAS_PETICIONES', 'Demasiadas peticiones. Espera un minuto.')),
  }));
  app.use(express.json({ limit: '20kb' }));

  app.get('/api/salud', (_req, res) => res.json({ estado: 'ok', fecha: new Date().toISOString() }));
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openapi));
  app.use('/api', autenticar({ verificarToken, administradores, vendedores }), rutasInventario(crearServicioInventario(almacen)));

  app.use((_req, _res, next) => next(new ErrorApi(404, 'NO_ENCONTRADO', 'La ruta no existe.')));
  app.use((err, _req, res, _next) => {
    if (err.type === 'entity.parse.failed') err = new ErrorApi(400, 'JSON_INVALIDO', 'El cuerpo no es un JSON válido.');
    if (err.type === 'entity.too.large') err = new ErrorApi(413, 'CUERPO_MUY_GRANDE', 'El cuerpo es demasiado grande.');
    if (!(err instanceof ErrorApi)) {
      console.error(err);
      err = new ErrorApi(500, 'ERROR_INTERNO', 'Ocurrió un error inesperado.');
    }
    res.status(err.estado).json({ error: { codigo: err.codigo, mensaje: err.message, detalles: err.detalles } });
  });
  return app;
}
module.exports = { crearApp };
