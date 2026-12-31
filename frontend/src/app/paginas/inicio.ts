import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, inject, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TablaMovimientos } from '../comunes/tabla-movimientos';
import { Api, mensajeDeError } from '../nucleo/api';

@Component({
  selector: 'app-inicio',
  imports: [CurrencyPipe, DecimalPipe, RouterLink, TablaMovimientos],
  template: `
    <h1>Resumen</h1>
    @if (datos.error()) { <p class="aviso-error mt-4" role="alert">{{ mensaje(datos.error()) }}</p> }
    @else if (datos.value(); as r) {
      <dl class="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div class="tarjeta"><dt class="text-sm text-stone-600">Valor del inventario</dt><dd class="mt-1 text-xl font-semibold tabular-nums sm:text-2xl">{{ r.valorInventario | currency: 'COP' : 'symbol-narrow' : '1.0-0' }}</dd></div>
        <div class="tarjeta"><dt class="text-sm text-stone-600">Unidades en stock</dt><dd class="mt-1 text-xl font-semibold tabular-nums sm:text-2xl">{{ r.unidades | number }}</dd></div>
        <div class="tarjeta"><dt class="text-sm text-stone-600">Productos</dt><dd class="mt-1 text-xl font-semibold tabular-nums sm:text-2xl">{{ r.totalProductos }}</dd></div>
        <div class="tarjeta"><dt class="text-sm text-stone-600">Categorías</dt><dd class="mt-1 text-xl font-semibold tabular-nums sm:text-2xl">{{ r.totalCategorias }}</dd></div>
      </dl>
      <div class="mt-4 grid items-start gap-4 lg:grid-cols-2">
        <section class="tarjeta">
          <h2>Por reponer</h2>
          <ul class="mt-2 divide-y divide-stone-200">
            @for (p of r.productosBajoStock; track p.id) {
              <li class="flex items-center justify-between gap-4 py-3">
                <a class="font-medium text-hoja-700 underline-offset-2 hover:underline" [routerLink]="['/productos', p.id]">{{ p.nombre }}</a>
                <span class="chip" [class]="p.stock === 0 ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-900'">{{ p.stock === 0 ? 'Agotado' : 'Quedan ' + p.stock + ' de mínimo ' + p.stockMinimo }}</span>
              </li>
            } @empty { <li class="py-3 text-sm text-stone-600">Ningún producto está por debajo de su mínimo.</li> }
          </ul>
        </section>
        <section class="tarjeta"><h2>Últimos movimientos</h2><app-tabla-movimientos class="mt-2 block" [movimientos]="r.ultimosMovimientos" /></section>
      </div>
    } @else { <p class="mt-4 text-stone-600">Cargando…</p> }
  `,
})
export class Inicio {
  private readonly api = inject(Api);
  protected readonly mensaje = mensajeDeError;
  protected readonly datos = resource({ loader: () => this.api.resumen() });
}
