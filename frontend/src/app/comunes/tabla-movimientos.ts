import { DatePipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { Movimiento } from '../nucleo/modelos';

@Component({
  selector: 'app-tabla-movimientos',
  imports: [DatePipe],
  template: `
    @if (movimientos().length) {
      <ul class="divide-y divide-stone-200">
        @for (m of movimientos(); track m.id) {
          <li class="flex items-start justify-between gap-4 py-3">
            <div class="min-w-0">
              @if (conProducto()) { <p class="font-medium text-stone-900">{{ m.productoNombre }}</p> }
              <p class="text-sm text-stone-600">{{ m.nota || 'Sin nota' }}</p>
              <p class="text-xs break-words text-stone-500">{{ m.fecha | date: 'd MMM y, h:mm a' }}, {{ m.usuario }}</p>
            </div>
            <div class="shrink-0 text-right">
              <p class="font-semibold tabular-nums" [class]="m.tipo === 'entrada' ? 'text-hoja-700' : 'text-amber-800'">
                {{ m.tipo === 'entrada' ? '+' : '−' }}{{ m.cantidad }}
              </p>
              <p class="text-xs text-stone-500">Quedan {{ m.stockResultante }}</p>
            </div>
          </li>
        }
      </ul>
    } @else { <p class="py-4 text-sm text-stone-600">Todavía no hay movimientos.</p> }
  `,
})
export class TablaMovimientos {
  readonly movimientos = input.required<Movimiento[]>();
  readonly conProducto = input(true);
}
