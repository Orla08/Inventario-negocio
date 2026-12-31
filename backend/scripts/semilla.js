// Crea las dos cuentas de demostración y datos de ejemplo (ficticios).
// Claves por variables de entorno: CLAVE_ADMIN y CLAVE_VENDEDOR.
const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');
const config = require('../src/config');
const { crearAlmacenFirestore } = require('../src/datos/firestore');
const { crearServicioInventario } = require('../src/servicios/inventario');

const CATEGORIAS = [['Bebidas', 'Gaseosas, jugos y agua'], ['Abarrotes', 'Granos, aceites y enlatados'], ['Aseo', 'Aseo del hogar y personal'], ['Lácteos', 'Leche, queso y yogur']];
const PRODUCTOS = [
  ['BEB-001', 'Agua sin gas 600 ml', 0, 2000, 48, 12], ['BEB-002', 'Gaseosa cola 1.5 L', 0, 6500, 8, 10],
  ['ABA-001', 'Arroz blanco 500 g', 1, 2800, 60, 20], ['ABA-002', 'Aceite vegetal 1 L', 1, 9800, 15, 8],
  ['ABA-003', 'Atún en agua 160 g', 1, 6200, 5, 10], ['ASE-001', 'Jabón de loza 450 g', 2, 5400, 18, 6],
  ['LAC-001', 'Leche entera 1 L', 3, 4600, 30, 15], ['LAC-002', 'Yogur de fresa 200 g', 3, 3200, 0, 6],
];

// Si la cuenta ya existe, le asigna la clave nueva: volver a ejecutar el script sirve para cambiarla.
async function cuenta(correo, clave) {
  const auth = getAuth();
  try {
    await auth.createUser({ email: correo, password: clave, emailVerified: true });
    console.log('Cuenta creada:', correo);
  } catch (e) {
    if (e.code !== 'auth/email-already-exists') throw e;
    await auth.updateUser((await auth.getUserByEmail(correo)).uid, { password: clave });
    console.log('Clave actualizada:', correo);
  }
}
(async () => {
  initializeApp({ projectId: config.proyecto });
  const { CLAVE_ADMIN, CLAVE_VENDEDOR } = process.env;
  if (!CLAVE_ADMIN || !CLAVE_VENDEDOR || !config.administradores[0] || !config.vendedores[0]) throw new Error('Faltan ADMIN_EMAILS, VENDEDOR_EMAILS, CLAVE_ADMIN o CLAVE_VENDEDOR.');
  await cuenta(config.administradores[0], CLAVE_ADMIN);
  await cuenta(config.vendedores[0], CLAVE_VENDEDOR);
  const s = crearServicioInventario(crearAlmacenFirestore(getFirestore()));
  if ((await s.listarCategorias()).length) return console.log('Ya hay datos; no se cargan ejemplos.');
  const ids = [];
  for (const [nombre, descripcion] of CATEGORIAS) ids.push((await s.crearCategoria({ nombre, descripcion })).id);
  for (const [codigo, nombre, c, precio, stock, stockMinimo] of PRODUCTOS) {
    await s.crearProducto({ codigo, nombre, categoriaId: ids[c], precio, stock, stockMinimo }, { correo: config.administradores[0] });
  }
  console.log(`Datos de ejemplo: ${CATEGORIAS.length} categorías y ${PRODUCTOS.length} productos.`);
})().catch((e) => { console.error(e.message); process.exit(1); });
