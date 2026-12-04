import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthStateService } from '../services/auth-state.service';

// Mensaje del backend cuando un cliente dado de baja intenta operar (R8).
export const MENSAJE_CLIENTE_DADO_DE_BAJA = 'El cliente esta dado de baja.';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const authStateService = inject(AuthStateService);
  const router = inject(Router);
  const token = authStateService.getToken();
  const isLoginRequest = /\/auth\/login(?:\?|$)/.test(request.url);

  const requestWithAuth = token
    ? request.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`,
        },
      })
    : request;

  return next(requestWithAuth).pipe(
    catchError((error) => {
      if (error?.status === 401) {
        if (isLoginRequest) {
          // En login dejamos que el componente muestre el mensaje especifico (ej. contrasena incorrecta).
          return throwError(() => error);
        }

        window.alert('Advertencia: debes iniciar sesion para realizar esta accion.');
        authStateService.logout();
        router.navigate(['/login']);
      } else if (error?.status === 403) {
        if (isLoginRequest) {
          // En login dejamos que el componente muestre el mensaje especifico del backend.
          return throwError(() => error);
        }

        if (error?.error?.message === MENSAJE_CLIENTE_DADO_DE_BAJA) {
          // R8: si lo dieron de baja con la sesion abierta, se cierra la sesion.
          window.alert('Tu cuenta esta dada de baja. Consulta con tu entrenador.');
          authStateService.logout();
          router.navigate(['/login']);
          return throwError(() => error);
        }

        window.alert('Advertencia: tu rol no tiene permiso para realizar esta accion.');

        const role = authStateService.getCurrentUser()?.role;
        if (role === 'ENTRENADOR') {
          router.navigate(['/menu-entrenador']);
        } else if (role === 'CLIENTE') {
          router.navigate(['/menu-cliente']);
        } else {
          router.navigate(['/']);
        }
      }

      return throwError(() => error);
    }),
  );
};
