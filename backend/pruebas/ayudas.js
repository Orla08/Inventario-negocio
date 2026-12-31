const request = require('supertest');
const { crearApp } = require('../src/app');
const { crearAlmacenMemoria } = require('../src/datos/memoria');

// La verificación del token se simula: el "token" es el nombre de la cuenta.
function preparar(opciones = {}) {
  const app = crearApp({
    almacen: crearAlmacenMemoria(),
    verificarToken: async (t) => {
      if (t === 'vencido') throw new Error('token vencido');
      return { uid: t, email: `${t}@tienda.test` };
    },
    origenes: ['http://localhost:4200'],
    administradores: ['admin@tienda.test'],
    vendedores: ['vendedor@tienda.test'],
    ...opciones,
  });
  const como = (cuenta) => ({
    get: (u) => request(app).get(u).set('Authorization', `Bearer ${cuenta}`),
    post: (u, d) => request(app).post(u).set('Authorization', `Bearer ${cuenta}`).send(d),
    put: (u, d) => request(app).put(u).set('Authorization', `Bearer ${cuenta}`).send(d),
    delete: (u) => request(app).delete(u).set('Authorization', `Bearer ${cuenta}`),
  });
  return { app, como };
}
async function conProducto(admin, stock = 10) {
  const categoria = (await admin.post('/api/categorias', { nombre: 'Bebidas' })).body;
  const producto = (await admin.post('/api/productos', {
    codigo: 'beb-001', nombre: 'Agua sin gas', categoriaId: categoria.id, precio: 2000, stock, stockMinimo: 3,
  })).body;
  return { categoria, producto };
}
module.exports = { preparar, conProducto };
