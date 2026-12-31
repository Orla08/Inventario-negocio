import { Component, inject, resource, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ErrorCampo } from '../comunes/error-campo';
import { Api, mensajeDeError } from '../nucleo/api';
import { Categoria } from '../nucleo/modelos';
import { Sesion } from '../nucleo/sesion';

@Component({
  selector: 'app-categorias',
  imports: [ReactiveFormsModule, ErrorCampo],
  template: `
    <h1>Categorías</h1>
    @if (error()) { <p class="aviso-error mt-4" role="alert">{{ error() }}</p> }
    <div class="mt-4 grid items-start gap-4 lg:grid-cols-[1.4fr_1fr]">
      <section class="tarjeta">
        @if (lista.error()) { <p class="aviso-error" role="alert">{{ mensaje(lista.error()) }}</p> }
        @else if (lista.hasValue()) {
          <ul class="divide-y divide-stone-200">
            @for (c of lista.value(); track c.id) {
              <li class="flex flex-wrap items-center justify-between gap-3 py-3">
                <div><p class="font-medium text-stone-900">{{ c.nombre }}</p><p class="text-sm text-stone-600">{{ c.descripcion }}</p></div>
                @if (sesion.esAdministrador()) {
                  <div class="flex gap-2">
                    @if (porEliminar() === c.id) {
                      <button class="boton-peligro" [disabled]="ocupado()" (click)="eliminar(c.id)">Sí, eliminar</button>
                      <button class="boton-suave" (click)="porEliminar.set('')">No</button>
                    } @else {
                      <button class="boton-suave" [attr.aria-label]="'Editar ' + c.nombre" (click)="editar(c)">Editar</button>
                      <button class="boton-peligro" [attr.aria-label]="'Eliminar ' + c.nombre" (click)="porEliminar.set(c.id)">Eliminar</button>
                    }
                  </div>
                }
              </li>
            } @empty { <li class="py-3 text-stone-600">Todavía no hay categorías.</li> }
          </ul>
        } @else { <p class="text-stone-600">Cargando…</p> }
      </section>
      @if (sesion.esAdministrador()) {
        <form class="tarjeta space-y-3" [formGroup]="form" (ngSubmit)="guardar()" novalidate>
          <h2>{{ editando() ? 'Editar categoría' : 'Agregar categoría' }}</h2>
          <div><label class="etiqueta" for="nombre">Nombre</label>
            <input class="campo" id="nombre" formControlName="nombre" />
            <app-error-campo [errores]="form.controls.nombre.errors" [mostrar]="revisado() && form.controls.nombre.invalid" /></div>
          <div><label class="etiqueta" for="descripcion">Descripción (opcional)</label>
            <input class="campo" id="descripcion" maxlength="200" formControlName="descripcion" /></div>
          <div class="flex gap-2">
            <button class="boton" [disabled]="ocupado()">Guardar categoría</button>
            @if (editando()) { <button class="boton-suave" type="button" (click)="limpiar()">Cancelar</button> }
          </div>
        </form>
      }
    </div>
  `,
})
export class Categorias {
  private readonly api = inject(Api);
  protected readonly sesion = inject(Sesion);
  protected readonly mensaje = mensajeDeError;
  protected readonly lista = resource({ loader: () => this.api.categorias() });
  protected readonly form = inject(NonNullableFormBuilder).group({
    nombre: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(60)]],
    descripcion: [''],
  });
  protected readonly editando = signal('');
  protected readonly porEliminar = signal('');
  protected readonly error = signal('');
  protected readonly ocupado = signal(false);
  protected readonly revisado = signal(false);

  protected editar(c: Categoria) {
    this.editando.set(c.id);
    this.form.setValue({ nombre: c.nombre, descripcion: c.descripcion });
  }
  protected limpiar() {
    this.editando.set('');
    this.revisado.set(false);
    this.form.reset();
  }
  protected async guardar() {
    this.revisado.set(true);
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const datos = this.form.getRawValue();
    await this.hacer(async () => {
      if (this.editando()) await this.api.actualizarCategoria(this.editando(), datos);
      else await this.api.crearCategoria(datos);
      this.limpiar();
    });
  }
  protected eliminar(id: string) {
    return this.hacer(async () => {
      await this.api.eliminarCategoria(id);
      if (this.editando() === id) this.limpiar();
    });
  }
  private async hacer(accion: () => Promise<void>) {
    this.ocupado.set(true);
    this.error.set('');
    try { await accion(); this.lista.reload(); }
    catch (e) { this.error.set(mensajeDeError(e)); }
    finally { this.ocupado.set(false); this.porEliminar.set(''); }
  }
}
