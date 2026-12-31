const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');
const config = require('./config');
const { crearApp } = require('./app');
const { crearAlmacenFirestore } = require('./datos/firestore');

initializeApp({ projectId: config.proyecto });
const app = crearApp({
  almacen: crearAlmacenFirestore(getFirestore()),
  verificarToken: (token) => getAuth().verifyIdToken(token),
  origenes: config.origenes,
  administradores: config.administradores,
  vendedores: config.vendedores,
});
const servidor = app.listen(config.puerto, () => console.log(`API de inventario en el puerto ${config.puerto}`));
process.on('SIGTERM', () => servidor.close(() => process.exit(0)));
