import { Injectable, signal, computed } from '@angular/core';

export type UserRole = 'CLIENTE' | 'ENTRENADOR';

const ROLES_VALIDOS: readonly string[] = ['CLIENTE', 'ENTRENADOR'];

export interface CurrentUser {
  id: string;
  email: string;
  nombre?: string;
  apellido?: string;
  role: UserRole;
  dni?: string;
}

// Service de estado de sesion. Unica fuente de verdad sobre el usuario
// autenticado. Expuesto como readonly para que nadie mute el estado desde afuera.
@Injectable({
  providedIn: 'root',
})
export class AuthStateService {
  // Se carga el usuario antes que el token: si quedo un rol viejo en storage
  // (por ejemplo 'ADMIN'), se limpia la sesion completa para obligar a reingresar.
  private readonly _currentUser = signal<CurrentUser | null>(this.loadUserFromStorage());
  private readonly _token = signal<string | null>(this.loadTokenFromStorage());

  // Solo lectura para los consumidores.
  readonly currentUser = this._currentUser.asReadonly();
  readonly isLoggedIn = computed(
    () => this._currentUser() !== null && this._token() !== null,
  );

  private loadUserFromStorage(): CurrentUser | null {
    try {
      const userJson = localStorage.getItem('currentUser');
      if (!userJson) {
        return null;
      }
      const parsed = JSON.parse(userJson) as Partial<CurrentUser> | null;
      if (!parsed || typeof parsed.role !== 'string' || !ROLES_VALIDOS.includes(parsed.role)) {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('currentUser');
        return null;
      }
      return parsed as CurrentUser;
    } catch {
      return null;
    }
  }

  private loadTokenFromStorage(): string | null {
    try {
      return localStorage.getItem('accessToken');
    } catch {
      return null;
    }
  }

  setSession(user: CurrentUser, token: string): void {
    this._token.set(token);
    this._currentUser.set(user);
    localStorage.setItem('accessToken', token);
    localStorage.setItem('currentUser', JSON.stringify(user));
  }

  getCurrentUser(): CurrentUser | null {
    return this._currentUser();
  }

  getToken(): string | null {
    return this._token();
  }

  logout(): void {
    this._token.set(null);
    this._currentUser.set(null);
    localStorage.removeItem('accessToken');
    localStorage.removeItem('currentUser');
  }
}
