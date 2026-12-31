import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { from, switchMap } from 'rxjs';
import { Sesion } from './sesion';

/** Dirige las peticiones /api al servidor configurado en config.json y les agrega el token. */
export const conToken: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith('/api/')) return next(req);
  const sesion = inject(Sesion);
  const url = sesion.apiUrl + req.url;
  return from(sesion.token()).pipe(
    switchMap((t) => next(req.clone(t ? { url, setHeaders: { Authorization: `Bearer ${t}` } } : { url }))),
  );
};
export const exigeSesion: CanActivateFn = () => (inject(Sesion).perfil() ? true : inject(Router).parseUrl('/ingresar'));
export const exigeAdministrador: CanActivateFn = () => (inject(Sesion).esAdministrador() ? true : inject(Router).parseUrl('/productos'));
export const sinSesion: CanActivateFn = () => (inject(Sesion).perfil() ? inject(Router).parseUrl('/') : true);
