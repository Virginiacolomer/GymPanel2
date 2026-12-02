import { TestBed } from '@angular/core/testing';
import { AuthStateService } from './auth-state.service';

describe('AuthStateService', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('conserva una sesion valida con rol ENTRENADOR almacenada en localStorage', () => {
    localStorage.setItem('accessToken', 'token-ok');
    localStorage.setItem(
      'currentUser',
      JSON.stringify({ id: '1', email: 'coach@mail.com', role: 'ENTRENADOR' }),
    );

    const service = TestBed.inject(AuthStateService);

    expect(service.isLoggedIn()).toBe(true);
    expect(service.getCurrentUser()?.role).toBe('ENTRENADOR');
    expect(service.getToken()).toBe('token-ok');
  });

  it('limpia la sesion si en localStorage quedo un rol desconocido (como el antiguo ADMIN)', () => {
    localStorage.setItem('accessToken', 'token-viejo');
    localStorage.setItem(
      'currentUser',
      JSON.stringify({ id: '1', email: 'admin@mail.com', role: 'ADMIN' }),
    );

    const service = TestBed.inject(AuthStateService);

    expect(service.isLoggedIn()).toBe(false);
    expect(service.getCurrentUser()).toBeNull();
    expect(service.getToken()).toBeNull();
    expect(localStorage.getItem('accessToken')).toBeNull();
    expect(localStorage.getItem('currentUser')).toBeNull();
  });
});
