const request = require('supertest');
const { preparar, conProducto } = require('./ayudas');

let app, admin, vendedor;
beforeEach(() => {
  const p = preparar();
  app = p.app; admin = p.como('admin'); vendedor = p.como('vendedor');
});

describe('acceso', () => {
  test('salud es pública y el resto exige sesión (401)', async () => {
    expect((await request(app).get('/api/salud')).status).toBe(200);
    expect((await request(app).get('/api/productos')).status).toBe(401);
    expect((await request(app).get('/api/productos').set('Authorization', 'Bearer vencido')).status).toBe(401);
  });
  test('una cuenta fuera de las listas recibe 403', async () => {
    expect((await preparar().como('intruso').get('/api/productos')).status).toBe(403);
  });
  test('el vendedor consulta y mueve stock, pero no administra', async () => {
    const { producto } = await conProducto(admin);
    expect((await vendedor.get('/api/perfil')).body).toEqual({ correo: 'vendedor@tienda.test', rol: 'vendedor' });
    expect((await vendedor.delete(`/api/productos/${producto.id}`)).status).toBe(403);
    expect((await vendedor.post(`/api/productos/${producto.id}/movimientos`, { tipo: 'salida', cantidad: 1 })).status).toBe(201);
  });
  test('CORS solo autoriza el origen configurado', async () => {
    const pide = (o) => request(app).options('/api/productos').set('Origin', o).set('Access-Control-Request-Method', 'POST');
    expect((await pide('http://localhost:4200')).headers['access-control-allow-origin']).toBe('http://localhost:4200');
    expect((await pide('https://otro.test')).headers['access-control-allow-origin']).toBeUndefined();
  });
  test('limita el exceso de peticiones (429)', async () => {
    const { app: a } = preparar({ limitePorMinuto: 2 });
    await request(a).get('/api/salud'); await request(a).get('/api/salud');
    expect((await request(a).get('/api/salud')).status).toBe(429);
  });
});

describe('categorías', () => {
  test('CRUD completo', async () => {
    const c = await admin.post('/api/categorias', { nombre: 'Lácteos', descripcion: 'Leche' });
    expect(c.status).toBe(201);
    expect(c.headers.location).toBe(`/api/categorias/${c.body.id}`);
    expect(c.body).not.toHaveProperty('clave');
    expect((await admin.put(`/api/categorias/${c.body.id}`, { nombre: 'Lácteos y huevos' })).body.nombre).toBe('Lácteos y huevos');
    expect((await admin.get('/api/categorias')).body).toHaveLength(1);
    expect((await admin.delete(`/api/categorias/${c.body.id}`)).status).toBe(204);
    expect((await admin.get(`/api/categorias/${c.body.id}`)).status).toBe(404);
  });
  test('no admite nombres repetidos ni eliminar una con productos (409)', async () => {
    const { categoria } = await conProducto(admin);
    expect((await admin.post('/api/categorias', { nombre: 'BEBIDAS' })).status).toBe(409);
    expect((await admin.delete(`/api/categorias/${categoria.id}`)).status).toBe(409);
  });
});

describe('productos', () => {
  test('CRUD completo y filtros', async () => {
    const { categoria, producto } = await conProducto(admin, 2);
    expect(producto).toMatchObject({ codigo: 'BEB-001', stock: 2 });
    expect((await admin.get('/api/productos?q=AGUA&bajoStock=true')).body).toHaveLength(1);
    expect((await admin.get('/api/productos?q=arroz')).body).toHaveLength(0);
    const editado = await admin.put(`/api/productos/${producto.id}`, { codigo: 'BEB-001', nombre: 'Agua con gas', categoriaId: categoria.id, precio: 2500, stockMinimo: 1 });
    expect(editado.body).toMatchObject({ nombre: 'Agua con gas', precio: 2500, stock: 2 });
    expect((await admin.delete(`/api/productos/${producto.id}`)).status).toBe(204);
    expect((await admin.get(`/api/productos/${producto.id}`)).status).toBe(404);
  });
  test('datos inválidos responden 400 con el detalle por campo', async () => {
    const r = await admin.post('/api/productos', { codigo: 'X 1', nombre: 'A', precio: -5 });
    expect(r.status).toBe(400);
    expect(r.body.error.detalles.map((d) => d.campo)).toEqual(expect.arrayContaining(['codigo', 'nombre', 'categoriaId', 'precio', 'stockMinimo']));
  });
  test('categoría inexistente da 404 y código repetido da 409', async () => {
    const { categoria } = await conProducto(admin);
    const datos = { codigo: 'BEB-001', nombre: 'Otra agua', precio: 1, stockMinimo: 0 };
    expect((await admin.post('/api/productos', { ...datos, categoriaId: 'no-existe' })).status).toBe(404);
    expect((await admin.post('/api/productos', { ...datos, categoriaId: categoria.id })).status).toBe(409);
  });
  test('el stock no se puede cambiar editando el producto', async () => {
    const { categoria, producto } = await conProducto(admin);
    const r = await admin.put(`/api/productos/${producto.id}`, { codigo: 'BEB-001', nombre: 'Agua', categoriaId: categoria.id, precio: 1, stockMinimo: 0, stock: 999 });
    expect(r.status).toBe(400);
  });
});

describe('movimientos y resumen', () => {
  test('actualizan el stock y dejan historial', async () => {
    const { producto } = await conProducto(admin, 10);
    const url = `/api/productos/${producto.id}/movimientos`;
    expect((await admin.post(url, { tipo: 'salida', cantidad: 8, nota: 'Venta' })).body.stockResultante).toBe(2);
    expect((await admin.post(url, { tipo: 'salida', cantidad: 3 })).status).toBe(409);
    expect((await admin.get(`/api/productos/${producto.id}`)).body.stock).toBe(2);
    expect((await admin.get(url)).body).toHaveLength(2);
    expect((await admin.get('/api/resumen')).body).toMatchObject({ totalProductos: 1, unidades: 2, valorInventario: 4000 });
    expect((await admin.get('/api/resumen')).body.productosBajoStock).toHaveLength(1);
  });
});

describe('errores generales', () => {
  test('JSON mal formado da 400 y ruta desconocida da 404', async () => {
    const r = await request(app).post('/api/categorias').set('Authorization', 'Bearer admin').set('Content-Type', 'application/json').send('{mal');
    expect(r.status).toBe(400);
    expect((await admin.get('/api/nada')).status).toBe(404);
  });
  test('un fallo inesperado da 500 sin exponer detalles', async () => {
    const espia = jest.spyOn(console, 'error').mockImplementation(() => {});
    const { como } = preparar({ almacen: { listar: async () => { throw new Error('secreto interno'); } } });
    const r = await como('admin').get('/api/productos');
    expect(r.status).toBe(500);
    expect(JSON.stringify(r.body)).not.toContain('secreto');
    espia.mockRestore();
  });
});
