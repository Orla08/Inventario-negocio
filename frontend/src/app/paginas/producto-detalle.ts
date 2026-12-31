import { CurrencyPipe } from '@angular/common';
import { Component, inject, input, resource, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { entero, ErrorCampo } from '../comunes/error-campo';
import { TablaMovimientos } from '../comunes/tabla-movimientos';
import { Api, mensajeDeError } from '../nucleo/api';
import { TipoMovimiento } from '../nucleo/modelos';
import { Sesion } from '../nucleo/sesion';

@Component({
  selector: 'app-producto-detalle',
  imports: [CurrencyPipe, ReactiveFormsModule, RouterLink, ErrorCampo, TablaMovimientos],
  template: `
    <a class="text-sm text-hoja-700 underline-offset-2 hover:underline" routerLink="/productos">Volver a productos</a>
    @if (datos.error()) { <p class="aviso-error mt-4" role="alert">{{ mensaje(datos.error()) }}</p> }
    @else if (datos.value(); as d) {
      <div class="mt-2 flex flex-wrap items-center justify-between gap-3">
        <h1>{{ d.producto.nombre }}</h1>
        @if (sesion.esAdministrador()) {
          <div class="flex flex-wrap gap-2">
            @if (confirmando()) {
              <span class="self-center text-sm">¿Eliminar este producto?</span>
              <button class="boton-peligro" [disabled]="ocupado()" (click)="eliminar()">Sí, eliminar</button>
              <button class="boton-suave" (click)="confirmando.set(false)">No</button>
            } @else {
              <a class="boton-suave" [routerLink]="['/productos', id(), 'editar']">Editar</a>
              <button class="boton-peligro" (click)="confirmando.set(true)">Eliminar</button>
            }
          </div>
        }
      </div>
      @if (error()) { <p class="aviso-error mt-3" role="alert">{{ error() }}</p> }
      <div class="mt-4 grid items-start gap-4 lg:grid-cols-[1fr_1.4fr]">
        <div class="space-y-4">
          <section class="tarjeta">
            <p class="text-sm text-stone-600">Stock actual</p>
            <p class="text-4xl font-semibold tabular-nums" [class]="d.producto.stock <= d.producto.stockMinimo ? 'text-amber-800' : 'text-hoja-700'">{{ d.producto.stock }}</p>
            <dl class="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
              <dt class="text-stone-600">Código</dt><dd>{{ d.producto.codigo }}</dd>
              <dt class="text-stone-600">Categoría</dt><dd>{{ d.categoria }}</dd>
              <dt class="text-stone-600">Precio</dt><dd>{{ d.producto.precio | currency: 'COP' : 'symbol-narrow' : '1.0-0' }}</dd>
              <dt class="text-stone-600">Stock mínimo</dt><dd>{{ d.producto.stockMinimo }}</dd>
            </dl>
          </section>
          <form class="tarjeta space-y-3" [formGroup]="form" (ngSubmit)="registrar()" novalidate>
            <h2>Registrar movimiento</h2>
            <fieldset class="flex gap-5"><legend class="etiqueta">Tipo</legend>
              <label class="flex min-h-11 items-center gap-2"><input class="size-5 accent-hoja-600" type="radio" value="entrada" formControlName="tipo" /> Entrada</label>
              <label class="flex min-h-11 items-center gap-2"><input class="size-5 accent-hoja-600" type="radio" value="salida" formControlName="tipo" /> Salida</label>
            </fieldset>
            <div><label class="etiqueta" for="cantidad">Cantidad</label>
              <input class="campo" id="cantidad" type="number" inputmode="numeric" min="1" formControlName="cantidad" />
              <app-error-campo [errores]="form.controls.cantidad.errors" [mostrar]="revisado() && form.controls.cantidad.invalid" /></div>
            <div><label class="etiqueta" for="nota">Nota (opcional)</label>
              <input class="campo" id="nota" maxlength="120" formControlName="nota" /></div>
            <button class="boton" [disabled]="ocupado()">Registrar</button>
          </form>
        </div>
        <section class="tarjeta"><h2>Historial</h2><app-tabla-movimientos class="mt-2 block" [movimientos]="d.movimientos" [conProducto]="false" /></section>
      </div>
    } @else { <p class="mt-4 text-stone-600">Cargando…</p> }
  `,
})
export class ProductoDetalle {
  readonly id = input.required<string>();
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  protected readonly sesion = inject(Sesion);
  protected readonly mensaje = mensajeDeError;
  protected readonly datos = resource({
    params: () => this.id(),
    loader: async ({ params: id }) => {
      const [producto, movimientos, categorias] = await Promise.all([this.api.producto(id), this.api.movimientosDe(id), this.api.categorias()]);
      return { producto, movimientos, categoria: categorias.find((c) => c.id === producto.categoriaId)?.nombre ?? '' };
    },
  });
  protected readonly form = inject(FormBuilder).group({
    tipo: ['salida' as TipoMovimiento],
    cantidad: [null as number | null, [Validators.required, Validators.min(1), entero]],
    nota: [''],
  });
  protected readonly error = signal('');
  protected readonly ocupado = signal(false);
  protected readonly revisado = signal(false);
  protected readonly confirmando = signal(false);

  protected async registrar() {
    this.revisado.set(true);
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    await this.hacer(async () => {
      await this.api.registrarMovimiento(this.id(), { tipo: v.tipo!, cantidad: v.cantidad!, nota: v.nota ?? '' });
      this.form.reset({ tipo: v.tipo, cantidad: null, nota: '' });
      this.revisado.set(false);
      this.datos.reload();
    });
  }
  protected eliminar() {
    return this.hacer(async () => {
      await this.api.eliminarProducto(this.id());
      await this.router.navigateByUrl('/productos');
    });
  }
  private async hacer(accion: () => Promise<void>) {
    this.ocupado.set(true);
    this.error.set('');
    try { await accion(); } catch (e) { this.error.set(mensajeDeError(e)); } finally { this.ocupado.set(false); }
  }
}
