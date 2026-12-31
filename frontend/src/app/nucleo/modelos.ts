export type Rol = 'administrador' | 'vendedor';
export interface Perfil { correo: string; rol: Rol }
export interface Categoria { id: string; nombre: string; descripcion: string }
export type CategoriaDatos = Omit<Categoria, 'id'>;
export interface Producto {
  id: string; codigo: string; nombre: string; categoriaId: string;
  precio: number; stock: number; stockMinimo: number;
}
export type ProductoDatos = Omit<Producto, 'id' | 'stock'> & { stock?: number };
export type TipoMovimiento = 'entrada' | 'salida';
export interface MovimientoDatos { tipo: TipoMovimiento; cantidad: number; nota: string }
export interface Movimiento extends MovimientoDatos {
  id: string; productoId: string; productoNombre: string; stockResultante: number; usuario: string; fecha: string;
}
export interface Resumen {
  totalProductos: number; totalCategorias: number; unidades: number; valorInventario: number;
  productosBajoStock: Producto[]; ultimosMovimientos: Movimiento[];
}
