import { Component, inject, input, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { entero, ErrorCampo } from '../comunes/error-campo';
import { Api, mensajeDeError } from '../nucleo/api';
import { Categoria, ProductoDatos } from '../nucleo/modelos';

@Component({
  selector: 'app-producto-formulario',
  imports: [ReactiveFormsModule, RouterLink, ErrorCampo],
  template: `
    <h1>{{ id() ? 'Editar producto' : 'Agregar producto' }}</h1>
    <form class="tarjeta mt-4 grid max-w-2xl gap-4 sm:grid-cols-2" [formGroup]="form" (ngSubmit)="guardar()" novalidate>
      <div class="sm:col-span-2"><label class="etiqueta" for="nombre">Nombre</label>
        <input class="campo" id="nombre" formControlName="nombre" />
        <app-error-campo [errores]="form.controls.nombre.errors" [mostrar]="revisado() && form.controls.nombre.invalid" /></div>
      <div><label class="etiqueta" for="codigo">Código</label>
        <input class="campo uppercase" id="codigo" formControlName="codigo" />
        <app-error-campo [errores]="form.controls.codigo.errors" [mostrar]="revisado() && form.controls.codigo.invalid" /></div>
      <div><label class="etiqueta" for="categoria">Categoría</label>
        <select class="campo" id="categoria" formControlName="categoriaId">
          <option value="" disabled>Elige una categoría</option>
          @for (c of categorias(); track c.id) { <option [value]="c.id">{{ c.nombre }}</option> }
        </select>
        <app-error-campo [errores]="form.controls.categoriaId.errors" [mostrar]="revisado() && form.controls.categoriaId.invalid" /></div>
      <div><label class="etiqueta" for="precio">Precio en pesos</label>
        <input class="campo" id="precio" type="number" inputmode="numeric" min="0" formControlName="precio" />
        <app-error-campo [errores]="form.controls.precio.errors" [mostrar]="revisado() && form.controls.precio.invalid" /></div>
      <div><label class="etiqueta" for="minimo">Stock mínimo</label>
        <input class="campo" id="minimo" type="number" inputmode="numeric" min="0" formControlName="stockMinimo" />
        <app-error-campo [errores]="form.controls.stockMinimo.errors" [mostrar]="revisado() && form.controls.stockMinimo.invalid" /></div>
      @if (!id()) {
        <div><label class="etiqueta" for="stock">Stock inicial</label>
          <input class="campo" id="stock" type="number" inputmode="numeric" min="0" formControlName="stock" />
          <app-error-campo [errores]="form.controls.stock.errors" [mostrar]="revisado() && form.controls.stock.invalid" /></div>
      }
      @if (error()) { <p class="aviso-error sm:col-span-2" role="alert">{{ error() }}</p> }
      <div class="flex flex-wrap gap-3 sm:col-span-2">
        <button class="boton" [disabled]="ocupado()">{{ ocupado() ? 'Guardando…' : 'Guardar producto' }}</button>
        <a class="boton-suave" [routerLink]="id() ? ['/productos', id()] : '/productos'">Cancelar</a>
      </div>
    </form>
  `,
})
export class ProductoFormulario implements OnInit {
  readonly id = input<string>();
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  protected readonly form = inject(FormBuilder).group({
    nombre: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(80)]],
    codigo: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(20), Validators.pattern(/^[A-Za-z0-9-]+$/)]],
    categoriaId: ['', Validators.required],
    precio: [null as number | null, [Validators.required, Validators.min(0), entero]],
    stockMinimo: [0 as number | null, [Validators.required, Validators.min(0), entero]],
    stock: [0 as number | null, [Validators.required, Validators.min(0), entero]],
  });
  protected readonly categorias = signal<Categoria[]>([]);
  protected readonly error = signal('');
  protected readonly ocupado = signal(false);
  protected readonly revisado = signal(false);

  async ngOnInit() {
    try {
      const id = this.id();
      const [categorias, producto] = await Promise.all([this.api.categorias(), id ? this.api.producto(id) : null]);
      this.categorias.set(categorias);
      if (producto) this.form.patchValue(producto);
    } catch (e) { this.error.set(mensajeDeError(e)); }
  }
  protected async guardar() {
    this.revisado.set(true);
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    this.ocupado.set(true);
    this.error.set('');
    const { stock, ...datos } = this.form.getRawValue();
    const id = this.id();
    try {
      const p = id
        ? await this.api.actualizarProducto(id, datos as ProductoDatos)
        : await this.api.crearProducto({ ...datos, stock } as ProductoDatos);
      await this.router.navigate(['/productos', p.id]);
    } catch (e) { this.error.set(mensajeDeError(e)); }
    finally { this.ocupado.set(false); }
  }
}
