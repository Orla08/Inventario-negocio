import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, resource, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api, mensajeDeError } from '../nucleo/api';
import { Sesion } from '../nucleo/sesion';

@Component({
  selector: 'app-productos',
  imports: [CurrencyPipe, RouterLink],
  template: `
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h1>Productos</h1>
      @if (sesion.esAdministrador()) { <a class="boton" routerLink="/productos/nuevo">Agregar producto</a> }
    </div>
    <div class="tarjeta mt-4 grid items-end gap-3 sm:grid-cols-[1fr_14rem_auto]">
      <div><label class="etiqueta" for="buscar">Buscar por nombre o código</label>
        <input class="campo" id="buscar" type="search" (input)="escribir($any($event.target).value)" /></div>
      <div><label class="etiqueta" for="filtro">Categoría</label>
        <select class="campo" id="filtro" (change)="categoriaId.set($any($event.target).value)">
          <option value="">Todas</option>
          @for (c of categorias.value(); track c.id) { <option [value]="c.id">{{ c.nombre }}</option> }
        </select></div>
      <label class="flex min-h-11 items-center gap-2 text-sm"><input class="size-5 accent-hoja-600" type="checkbox" (change)="bajoStock.set($any($event.target).checked)" /> Solo por reponer</label>
    </div>
    @if (productos.error() || categorias.error(); as e) { <p class="aviso-error mt-4" role="alert">{{ mensaje(e) }}</p> }
    @else if (productos.hasValue()) {
      <ul class="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        @for (p of productos.value(); track p.id) {
          <li>
            <a class="tarjeta block h-full hover:border-hoja-600" [routerLink]="['/productos', p.id]">
              <span class="flex items-start justify-between gap-3">
                <span class="font-medium text-stone-900">{{ p.nombre }}</span>
                <span class="chip" [class]="p.stock === 0 ? 'bg-red-100 text-red-800' : p.stock <= p.stockMinimo ? 'bg-amber-100 text-amber-900' : 'bg-hoja-100 text-hoja-900'">{{ p.stock === 0 ? 'Agotado' : p.stock + ' und.' }}</span>
              </span>
              <span class="mt-1 block text-sm text-stone-600">{{ p.codigo }}, {{ nombres().get(p.categoriaId) }}</span>
              <span class="mt-3 block font-semibold tabular-nums">{{ p.precio | currency: 'COP' : 'symbol-narrow' : '1.0-0' }}</span>
            </a>
          </li>
        } @empty { <li class="tarjeta text-stone-600 sm:col-span-2 lg:col-span-3">No hay productos con esos filtros.</li> }
      </ul>
    } @else { <p class="mt-4 text-stone-600">Cargando…</p> }
  `,
})
export class Productos {
  private readonly api = inject(Api);
  protected readonly sesion = inject(Sesion);
  protected readonly mensaje = mensajeDeError;
  protected readonly q = signal('');
  protected readonly categoriaId = signal('');
  protected readonly bajoStock = signal(false);
  protected readonly categorias = resource({ loader: () => this.api.categorias() });
  protected readonly productos = resource({
    params: () => ({ q: this.q(), categoriaId: this.categoriaId(), bajoStock: this.bajoStock() }),
    loader: ({ params }) => this.api.productos(params),
  });
  protected readonly nombres = computed(() => new Map((this.categorias.hasValue() ? this.categorias.value() : []).map((c) => [c.id, c.nombre])));

  private espera?: ReturnType<typeof setTimeout>;
  /** Espera a que se deje de escribir para no consultar la API en cada tecla. */
  protected escribir(texto: string) {
    clearTimeout(this.espera);
    this.espera = setTimeout(() => this.q.set(texto.trim()), 300);
  }
}
