// Almacén sobre Cloud Firestore. En una transacción todas las lecturas van antes que las escrituras.
const conId = (doc) => (doc.exists ? { id: doc.id, ...doc.data() } : null);

function crearAlmacenFirestore(db) {
  const consulta = (col, filtros) =>
    Object.entries(filtros).reduce((q, [k, v]) => q.where(k, '==', v), db.collection(col));

  return {
    async obtener(col, id) { return conId(await db.collection(col).doc(id).get()); },
    async listar(col, { filtros = {}, orden, descendente = false, limite } = {}) {
      let q = consulta(col, filtros);
      if (orden) q = q.orderBy(orden, descendente ? 'desc' : 'asc');
      if (limite) q = q.limit(limite);
      return (await q.get()).docs.map(conId);
    },
    transaccion(fn) {
      return db.runTransaction((t) => fn({
        obtener: async (col, id) => conId(await t.get(db.collection(col).doc(id))),
        buscar: async (col, filtros) => (await t.get(consulta(col, filtros))).docs.map(conId),
        crear(col, datos) { const ref = db.collection(col).doc(); t.create(ref, datos); return { id: ref.id, ...datos }; },
        actualizar(col, id, datos) { t.update(db.collection(col).doc(id), datos); },
        eliminar(col, id) { t.delete(db.collection(col).doc(id)); },
      }));
    },
  };
}
module.exports = { crearAlmacenFirestore };
