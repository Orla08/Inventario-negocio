import { Component, input } from '@angular/core';
import { AbstractControl } from '@angular/forms';

export function textoDeError(errores: Record<string, any> | null): string {
  if (!errores) return '';
  if (errores['required']) return 'Este campo es obligatorio.';
  if (errores['email']) return 'Escribe un correo válido.';
  if (errores['minlength']) return `Escribe al menos ${errores['minlength'].requiredLength} caracteres.`;
  if (errores['maxlength']) return `No puede pasar de ${errores['maxlength'].requiredLength} caracteres.`;
  if (errores['min']) return `El valor mínimo es ${errores['min'].min}.`;
  if (errores['entero']) return 'Debe ser un número entero, sin decimales.';
  if (errores['pattern']) return 'Usa solo letras, números y guiones.';
  return 'Revisa este campo.';
}
/** Validador: solo números enteros. */
export const entero = (c: AbstractControl) => (c.value === null || c.value === '' || Number.isInteger(c.value) ? null : { entero: true });

@Component({
  selector: 'app-error-campo',
  template: `@if (mostrar()) { <p class="mt-1 text-sm text-red-700" role="alert">{{ texto() }}</p> }`,
})
export class ErrorCampo {
  readonly errores = input<Record<string, any> | null>(null);
  readonly mostrar = input(false);
  protected texto() { return textoDeError(this.errores()); }
}
