import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ErrorCampo } from '../comunes/error-campo';
import { mensajeDeError } from '../nucleo/api';
import { Sesion } from '../nucleo/sesion';

@Component({
  selector: 'app-ingresar',
  imports: [ReactiveFormsModule, ErrorCampo],
  template: `
    <main class="flex min-h-dvh items-center justify-center p-4">
      <form class="tarjeta w-full max-w-sm space-y-4" [formGroup]="form" (ngSubmit)="entrar()" novalidate>
        <div>
          <h1>Inventario de la tienda</h1>
          <p class="mt-1 text-sm text-stone-600">Ingresa con la cuenta que te asignó el administrador.</p>
        </div>
        <div>
          <label class="etiqueta" for="correo">Correo</label>
          <input class="campo" id="correo" type="email" autocomplete="username" formControlName="correo" />
          <app-error-campo [errores]="form.controls.correo.errors" [mostrar]="revisado() && form.controls.correo.invalid" />
        </div>
        <div>
          <label class="etiqueta" for="clave">Contraseña</label>
          <input class="campo" id="clave" type="password" autocomplete="current-password" formControlName="clave" />
          <app-error-campo [errores]="form.controls.clave.errors" [mostrar]="revisado() && form.controls.clave.invalid" />
        </div>
        @if (error()) { <p class="aviso-error" role="alert">{{ error() }}</p> }
        <button class="boton w-full" [disabled]="ocupado()">{{ ocupado() ? 'Ingresando…' : 'Ingresar' }}</button>
      </form>
    </main>
  `,
})
export class Ingresar {
  private readonly sesion = inject(Sesion);
  private readonly router = inject(Router);
  protected readonly form = inject(NonNullableFormBuilder).group({
    correo: ['', [Validators.required, Validators.email]],
    clave: ['', [Validators.required, Validators.minLength(6)]],
  });
  protected readonly error = signal('');
  protected readonly ocupado = signal(false);
  protected readonly revisado = signal(false);

  protected async entrar() {
    this.revisado.set(true);
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    this.ocupado.set(true);
    this.error.set('');
    const { correo, clave } = this.form.getRawValue();
    try {
      await this.sesion.entrar(correo, clave);
      await this.router.navigateByUrl('/');
    } catch (e) {
      const codigo = (e as { code?: string }).code ?? '';
      this.error.set(
        codigo === 'auth/network-request-failed' ? 'No hay conexión. Revisa tu internet.'
        : codigo === 'auth/too-many-requests' ? 'Demasiados intentos. Espera unos minutos.'
        : codigo.startsWith('auth/') ? 'El correo o la contraseña no son correctos.'
        : mensajeDeError(e));
    } finally { this.ocupado.set(false); }
  }
}
