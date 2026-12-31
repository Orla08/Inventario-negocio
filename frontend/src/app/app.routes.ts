import { Routes } from '@angular/router';
import { exigeAdministrador, exigeSesion, sinSesion } from './nucleo/http';

export const routes: Routes = [
  { path: 'ingresar', title: 'Ingresar', canActivate: [sinSesion], loadComponent: () => import('./paginas/ingresar').then((m) => m.Ingresar) },
  {
    path: '', canActivate: [exigeSesion],
    children: [
      { path: '', pathMatch: 'full', title: 'Resumen', loadComponent: () => import('./paginas/inicio').then((m) => m.Inicio) },
      { path: 'productos', title: 'Productos', loadComponent: () => import('./paginas/productos').then((m) => m.Productos) },
      { path: 'productos/nuevo', title: 'Agregar producto', canActivate: [exigeAdministrador], loadComponent: () => import('./paginas/producto-formulario').then((m) => m.ProductoFormulario) },
      { path: 'productos/:id', title: 'Producto', loadComponent: () => import('./paginas/producto-detalle').then((m) => m.ProductoDetalle) },
      { path: 'productos/:id/editar', title: 'Editar producto', canActivate: [exigeAdministrador], loadComponent: () => import('./paginas/producto-formulario').then((m) => m.ProductoFormulario) },
      { path: 'categorias', title: 'Categorías', loadComponent: () => import('./paginas/categorias').then((m) => m.Categorias) },
      { path: 'movimientos', title: 'Movimientos', loadComponent: () => import('./paginas/movimientos').then((m) => m.Movimientos) },
    ],
  },
  { path: '**', redirectTo: '' },
];
