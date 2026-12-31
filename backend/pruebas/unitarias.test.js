const { calcularStock, crearServicioInventario } = require('../src/servicios/inventario');
const { crearAlmacenMemoria } = require('../src/datos/memoria');
const esquemas = require('../src/esquemas');

describe('calcularStock', () => {
  test('una entrada suma y una salida resta', () => {
    expect(calcularStock(10, 'entrada', 5)).toBe(15);
    expect(calcularStock(10, 'salida', 10)).toBe(0);
  });
  test('rechaza una salida mayor que el stock', () => {
    expect(() => calcularStock(3, 'salida', 4)).toThrow('Stock insuficiente');
  });
});

describe('esquemas de validación', () => {
  test('normaliza el código del producto a mayúsculas', () => {
    const r = esquemas.productoCrear.parse({ codigo: 'beb-1', nombre: 'Agua', categoriaId: 'x', precio: 1, stockMinimo: 0 });
    expect(r).toMatchObject({ codigo: 'BEB-1', stock: 0 });
  });
  test('rechaza precio negativo, decimales y campos desconocidos', () => {
    const base = { codigo: 'BEB-1', nombre: 'Agua', categoriaId: 'x', precio: 1, stockMinimo: 0 };
    expect(esquemas.productoCrear.safeParse({ ...base, precio: -1 }).success).toBe(false);
    expect(esquemas.productoCrear.safeParse({ ...base, precio: 1.5 }).success).toBe(false);
    expect(esquemas.productoCrear.safeParse({ ...base, otro: 1 }).success).toBe(false);
  });
});

test('dos salidas simultáneas no dejan el stock en negativo', async () => {
  const s = crearServicioInventario(crearAlmacenMemoria());
  const u = { correo: 'a@tienda.test' };
  const c = await s.crearCategoria({ nombre: 'Aseo', descripcion: '' });
  const p = await s.crearProducto({ codigo: 'A-1', nombre: 'Jabón', categoriaId: c.id, precio: 1, stock: 5, stockMinimo: 1 }, u);
  const r = await Promise.allSettled([1, 2].map(() => s.registrarMovimiento(p.id, { tipo: 'salida', cantidad: 4, nota: '' }, u)));
  expect(r.map((x) => x.status).sort()).toEqual(['fulfilled', 'rejected']);
  expect((await s.obtenerProducto(p.id)).stock).toBe(1);
});
