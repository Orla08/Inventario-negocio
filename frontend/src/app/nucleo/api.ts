import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { firstValueFrom, Observable } from 'rxjs';
import { Categoria, CategoriaDatos, Movimiento, MovimientoDatos, Perfil, Producto, ProductoDatos, Resumen } from './modelos';

/** Cliente de la API REST. Cada método corresponde a un endpoint del backend. */
@Service()
export class Api {
  private readonly http = inject(HttpClient);
  private pedir<T>(peticion: Observable<T>): Promise<T> { return firstValueFrom(peticion); }

  perfil() { return this.pedir(this.http.get<Perfil>('/api/perfil')); }
  resumen() { return this.pedir(this.http.get<Resumen>('/api/resumen')); }

  categorias() { return this.pedir(this.http.get<Categoria[]>('/api/categorias')); }
  crearCategoria(d: CategoriaDatos) { return this.pedir(this.http.post<Categoria>('/api/categorias', d)); }
  actualizarCategoria(id: string, d: CategoriaDatos) { return this.pedir(this.http.put<Categoria>(`/api/categorias/${id}`, d)); }
  eliminarCategoria(id: string) { return this.pedir(this.http.delete<void>(`/api/categorias/${id}`)); }

  productos(filtros: { q?: string; categoriaId?: string; bajoStock?: boolean } = {}) {
    const params: Record<string, string> = {};
    if (filtros.q) params['q'] = filtros.q;
    if (filtros.categoriaId) params['categoriaId'] = filtros.categoriaId;
    if (filtros.bajoStock) params['bajoStock'] = 'true';
    return this.pedir(this.http.get<Producto[]>('/api/productos', { params }));
  }
  producto(id: string) { return this.pedir(this.http.get<Producto>(`/api/productos/${id}`)); }
  crearProducto(d: ProductoDatos) { return this.pedir(this.http.post<Producto>('/api/productos', d)); }
  actualizarProducto(id: string, d: ProductoDatos) { return this.pedir(this.http.put<Producto>(`/api/productos/${id}`, d)); }
  eliminarProducto(id: string) { return this.pedir(this.http.delete<void>(`/api/productos/${id}`)); }

  movimientos() { return this.pedir(this.http.get<Movimiento[]>('/api/movimientos')); }
  movimientosDe(id: string) { return this.pedir(this.http.get<Movimiento[]>(`/api/productos/${id}/movimientos`)); }
  registrarMovimiento(id: string, d: MovimientoDatos) {
    return this.pedir(this.http.post<Movimiento>(`/api/productos/${id}/movimientos`, d));
  }
}

/** Convierte cualquier fallo en un mensaje que el usuario pueda entender. */
export function mensajeDeError(e: unknown): string {
  if (e instanceof HttpErrorResponse) {
    if (e.status === 0 || e.status === 502 || e.status === 503 || e.status === 504) {
      return 'No hay conexión con el servidor. Revisa tu internet e intenta de nuevo.';
    }
    const error = e.error?.error;
    const detalles = error?.detalles?.map((d: { mensaje: string }) => d.mensaje).join(' ');
    return detalles || error?.mensaje || 'Ocurrió un error inesperado.';
  }
  return 'Ocurrió un error inesperado.';
}
