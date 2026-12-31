import { Component, inject, resource } from '@angular/core';
import { TablaMovimientos } from '../comunes/tabla-movimientos';
import { Api, mensajeDeError } from '../nucleo/api';

@Component({
  selector: 'app-movimientos',
  imports: [TablaMovimientos],
  template: `
    <h1>Movimientos</h1>
    <p class="mt-1 text-sm text-stone-600">Las últimas 50 entradas y salidas. Para registrar una, abre el producto.</p>
    <section class="tarjeta mt-4">
      @if (datos.error()) { <p class="aviso-error" role="alert">{{ mensaje(datos.error()) }}</p> }
      @else if (datos.hasValue()) { <app-tabla-movimientos [movimientos]="datos.value()" /> }
      @else { <p class="text-stone-600">Cargando…</p> }
    </section>
  `,
})
export class Movimientos {
  private readonly api = inject(Api);
  protected readonly mensaje = mensajeDeError;
  protected readonly datos = resource({ loader: () => this.api.movimientos() });
}
