import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';
import { entero, textoDeError } from './comunes/error-campo';
import { TablaMovimientos } from './comunes/tabla-movimientos';
import { mensajeDeError } from './nucleo/api';

describe('validaciones del formulario', () => {
  it('entero rechaza decimales y acepta enteros', () => {
    expect(entero(new FormControl(2.5))).toEqual({ entero: true });
    expect(entero(new FormControl(2))).toBeNull();
  });
  it('explica el error en español', () => {
    expect(textoDeError({ required: true })).toBe('Este campo es obligatorio.');
    expect(textoDeError({ min: { min: 1 } })).toBe('El valor mínimo es 1.');
  });
});

describe('mensajeDeError', () => {
  it('usa el mensaje de la API y detecta la falta de conexión', () => {
    const conflicto = new HttpErrorResponse({ status: 409, error: { error: { mensaje: 'Stock insuficiente' } } });
    expect(mensajeDeError(conflicto)).toBe('Stock insuficiente');
    expect(mensajeDeError(new HttpErrorResponse({ status: 0 }))).toContain('No hay conexión');
  });
});

describe('TablaMovimientos', () => {
  it('avisa cuando no hay movimientos', async () => {
    const f = TestBed.createComponent(TablaMovimientos);
    f.componentRef.setInput('movimientos', []);
    await f.whenStable();
    expect(f.nativeElement.textContent).toContain('Todavía no hay movimientos.');
  });
});
