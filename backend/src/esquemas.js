const { z } = require('zod');

const texto = (campo, min, max) =>
  z.string({ error: `${campo} es obligatorio y debe ser texto.` }).trim()
    .min(min, `${campo} debe tener al menos ${min} caracteres.`)
    .max(max, `${campo} no puede pasar de ${max} caracteres.`);
const entero = (campo, min) =>
  z.number({ error: `${campo} es obligatorio y debe ser un número.` })
    .int(`${campo} debe ser un número entero.`)
    .min(min, `${campo} no puede ser menor que ${min}.`)
    .max(1_000_000_000, `${campo} es demasiado grande.`);

const categoria = z.strictObject({
  nombre: texto('El nombre', 3, 60),
  descripcion: texto('La descripción', 0, 200).default(''),
});
const productoEditar = z.strictObject({
  codigo: texto('El código', 2, 20).regex(/^[A-Za-z0-9-]+$/, 'El código solo admite letras, números y guiones.').transform((s) => s.toUpperCase()),
  nombre: texto('El nombre', 3, 80),
  categoriaId: texto('La categoría', 1, 60).regex(/^[A-Za-z0-9-]+$/, 'La categoría no es válida.'),
  precio: entero('El precio', 0),
  stockMinimo: entero('El stock mínimo', 0),
});
const productoCrear = productoEditar.extend({ stock: entero('El stock inicial', 0).default(0) });
const movimiento = z.strictObject({
  tipo: z.enum(['entrada', 'salida'], { error: 'El tipo debe ser "entrada" o "salida".' }),
  cantidad: entero('La cantidad', 1),
  nota: texto('La nota', 0, 120).default(''),
});
module.exports = { categoria, productoCrear, productoEditar, movimiento };
