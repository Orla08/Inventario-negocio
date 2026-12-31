// Almacén en memoria con la misma interfaz que el de Firestore. Lo usan las pruebas.
const { randomUUID } = require('node:crypto');

function crearAlmacenMemoria() {
  let tablas = {};
  let cola = Promise.resolve();
  const filas = (t, col) => Object.entries(t[col] || {}).map(([id, d]) => ({ id, ...d }));
  const coincide = (filtros) => (f) => Object.entries(filtros).every(([k, v]) => f[k] === v);

  return {
    async obtener(col, id) {
      const d = tablas[col]?.[id];
      return d ? { id, ...structuredClone(d) } : null;
    },
    async listar(col, { filtros = {}, orden, descendente = false, limite } = {}) {
      let r = structuredClone(filas(tablas, col).filter(coincide(filtros)));
      if (orden) r.sort((a, b) => (a[orden] < b[orden] ? -1 : a[orden] > b[orden] ? 1 : 0) * (descendente ? -1 : 1));
      return limite ? r.slice(0, limite) : r;
    },
    // Las transacciones se ejecutan de una en una; si fallan, no se guarda nada.
    transaccion(fn) {
      const turno = cola.then(async () => {
        const copia = structuredClone(tablas);
        const tabla = (col) => (copia[col] ||= {});
        const r = await fn({
          obtener: async (col, id) => (tabla(col)[id] ? { id, ...structuredClone(tabla(col)[id]) } : null),
          buscar: async (col, filtros) => structuredClone(filas(copia, col).filter(coincide(filtros))),
          crear(col, datos) { const id = randomUUID(); tabla(col)[id] = { ...datos }; return { id, ...datos }; },
          actualizar(col, id, datos) { Object.assign(tabla(col)[id], datos); },
          eliminar(col, id) { delete tabla(col)[id]; },
        });
        tablas = copia;
        return r;
      });
      cola = turno.catch(() => {});
      return turno;
    },
  };
}
module.exports = { crearAlmacenMemoria };
