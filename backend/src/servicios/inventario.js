// Reglas de negocio del inventario. No conoce HTTP ni Firestore: recibe el almacén por parámetro.
const { noEncontrado, conflicto } = require('../errores');

const ahora = () => new Date().toISOString();
const sinTildes = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

function calcularStock(stock, tipo, cantidad) {
  const nuevo = tipo === 'entrada' ? stock + cantidad : stock - cantidad;
  if (nuevo < 0) throw conflicto(`Stock insuficiente: hay ${stock} unidades y se intentan retirar ${cantidad}.`);
  return nuevo;
}

function crearServicioInventario(almacen) {
  const exigir = async (origen, col, id, que) => {
    const d = await origen.obtener(col, id);
    if (!d) throw noEncontrado(que);
    return d;
  };
  const exigirUnico = async (t, col, filtro, idPropio, mensaje) => {
    const otros = await t.buscar(col, filtro);
    if (otros.some((o) => o.id !== idPropio)) throw conflicto(mensaje);
  };
  const datosMovimiento = (producto, m, stockResultante, usuario) => ({
    productoId: producto.id, productoNombre: producto.nombre, tipo: m.tipo, cantidad: m.cantidad,
    nota: m.nota, stockResultante, usuario: usuario.correo, fecha: ahora(),
  });

  return {
    // --- Categorías ---
    listarCategorias: () => almacen.listar('categorias', { orden: 'nombre' }),
    obtenerCategoria: (id) => exigir(almacen, 'categorias', id, 'La categoría'),
    crearCategoria: (datos) => almacen.transaccion(async (t) => {
      const clave = sinTildes(datos.nombre);
      await exigirUnico(t, 'categorias', { clave }, null, 'Ya existe una categoría con ese nombre.');
      return t.crear('categorias', { ...datos, clave, creadoEn: ahora(), actualizadoEn: ahora() });
    }),
    actualizarCategoria: (id, datos) => almacen.transaccion(async (t) => {
      const actual = await exigir(t, 'categorias', id, 'La categoría');
      const clave = sinTildes(datos.nombre);
      await exigirUnico(t, 'categorias', { clave }, id, 'Ya existe una categoría con ese nombre.');
      const cambios = { ...datos, clave, actualizadoEn: ahora() };
      t.actualizar('categorias', id, cambios);
      return { ...actual, ...cambios };
    }),
    eliminarCategoria: (id) => almacen.transaccion(async (t) => {
      await exigir(t, 'categorias', id, 'La categoría');
      const productos = await t.buscar('productos', { categoriaId: id });
      if (productos.length) throw conflicto(`No se puede eliminar: tiene ${productos.length} producto(s) asociados.`);
      t.eliminar('categorias', id);
    }),

    // --- Productos ---
    async listarProductos({ q, categoriaId, bajoStock }) {
      let r = await almacen.listar('productos', { filtros: categoriaId ? { categoriaId } : {} });
      if (q) r = r.filter((p) => sinTildes(`${p.nombre} ${p.codigo}`).includes(sinTildes(q)));
      if (bajoStock) r = r.filter((p) => p.stock <= p.stockMinimo);
      return r.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    },
    obtenerProducto: (id) => exigir(almacen, 'productos', id, 'El producto'),
    crearProducto: (datos, usuario) => almacen.transaccion(async (t) => {
      await exigir(t, 'categorias', datos.categoriaId, 'La categoría');
      await exigirUnico(t, 'productos', { codigo: datos.codigo }, null, 'Ya existe un producto con ese código.');
      const p = t.crear('productos', { ...datos, creadoEn: ahora(), actualizadoEn: ahora() });
      if (p.stock > 0) {
        t.crear('movimientos', datosMovimiento(p, { tipo: 'entrada', cantidad: p.stock, nota: 'Stock inicial' }, p.stock, usuario));
      }
      return p;
    }),
    // El stock no se edita aquí: solo cambia registrando movimientos.
    actualizarProducto: (id, datos) => almacen.transaccion(async (t) => {
      const actual = await exigir(t, 'productos', id, 'El producto');
      await exigir(t, 'categorias', datos.categoriaId, 'La categoría');
      await exigirUnico(t, 'productos', { codigo: datos.codigo }, id, 'Ya existe un producto con ese código.');
      const cambios = { ...datos, actualizadoEn: ahora() };
      t.actualizar('productos', id, cambios);
      return { ...actual, ...cambios };
    }),
    eliminarProducto: (id) => almacen.transaccion(async (t) => {
      await exigir(t, 'productos', id, 'El producto');
      t.eliminar('productos', id);
    }),

    // --- Movimientos ---
    listarMovimientos: (limite = 50) => almacen.listar('movimientos', { orden: 'fecha', descendente: true, limite }),
    async movimientosDeProducto(id) {
      await exigir(almacen, 'productos', id, 'El producto');
      const r = await almacen.listar('movimientos', { filtros: { productoId: id } });
      return r.sort((a, b) => b.fecha.localeCompare(a.fecha));
    },
    registrarMovimiento: (id, m, usuario) => almacen.transaccion(async (t) => {
      const p = await exigir(t, 'productos', id, 'El producto');
      const stock = calcularStock(p.stock, m.tipo, m.cantidad);
      t.actualizar('productos', id, { stock, actualizadoEn: ahora() });
      return t.crear('movimientos', datosMovimiento(p, m, stock, usuario));
    }),

    async resumen() {
      const [productos, categorias, movimientos] = await Promise.all([
        almacen.listar('productos'), almacen.listar('categorias'),
        almacen.listar('movimientos', { orden: 'fecha', descendente: true, limite: 5 }),
      ]);
      const bajos = productos.filter((p) => p.stock <= p.stockMinimo).sort((a, b) => a.stock - b.stock);
      return {
        totalProductos: productos.length,
        totalCategorias: categorias.length,
        unidades: productos.reduce((s, p) => s + p.stock, 0),
        valorInventario: productos.reduce((s, p) => s + p.stock * p.precio, 0),
        productosBajoStock: bajos,
        ultimosMovimientos: movimientos,
      };
    },
  };
}
module.exports = { crearServicioInventario, calcularStock };
