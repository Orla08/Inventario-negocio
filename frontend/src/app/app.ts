import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Sesion } from './nucleo/sesion';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    @if (sesion.perfil(); as p) {
      <header class="bg-hoja-900 text-white">
        <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 px-4 pt-2 sm:py-2">
          <p class="font-semibold">Inventario de la tienda</p>
          <nav class="order-last -mx-4 flex w-[calc(100%+2rem)] overflow-x-auto px-2 text-sm sm:order-none sm:mx-0 sm:w-auto sm:flex-1 sm:px-0" aria-label="Principal">
            @for (e of enlaces; track e.ruta) {
              <a class="flex min-h-11 items-center border-b-2 border-transparent px-2.5 hover:text-hoja-100" [routerLink]="e.ruta" routerLinkActive="border-white! font-medium" ariaCurrentWhenActive="page" [routerLinkActiveOptions]="{ exact: e.ruta === '/' }">{{ e.texto }}</a>
            }
          </nav>
          <div class="flex items-center gap-3 text-sm">
            <span class="chip bg-hoja-100 text-hoja-900" [title]="p.correo">{{ p.rol }}</span>
            <button class="min-h-11 cursor-pointer underline-offset-2 hover:underline" (click)="salir()">Salir</button>
          </div>
        </div>
      </header>
      <main class="mx-auto max-w-6xl px-4 py-6"><router-outlet /></main>
    } @else { <router-outlet /> }
  `,
})
export class App {
  protected readonly sesion = inject(Sesion);
  private readonly router = inject(Router);
  protected readonly enlaces = [
    { ruta: '/', texto: 'Resumen' }, { ruta: '/productos', texto: 'Productos' },
    { ruta: '/categorias', texto: 'Categorías' }, { ruta: '/movimientos', texto: 'Movimientos' },
  ];
  protected async salir() {
    await this.sesion.salir();
    await this.router.navigateByUrl('/ingresar');
  }
}
