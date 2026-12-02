import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { AuthStateService } from '../services/auth-state.service';
import { authInterceptor } from './auth.interceptor';

describe('HU-004 / HU-005: authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let router: Router;
  let authStateMock: {
    getToken: ReturnType<typeof vi.fn>;
    getCurrentUser: ReturnType<typeof vi.fn>;
    logout: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    authStateMock = {
      getToken: vi.fn().mockReturnValue(null),
      getCurrentUser: vi.fn().mockReturnValue(null),
      logout: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthStateService, useValue: authStateMock },
      ],
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    vi.spyOn(window, 'alert').mockImplementation(() => undefined);
  });

  afterEach(() => {
    httpMock.verify();
    vi.restoreAllMocks();
  });

  it('HU-005 (CA-005.1): adjunta Authorization Bearer cuando existe token de sesión', () => {
    authStateMock.getToken.mockReturnValue('token-entrenador');

    http.post('/api/users/entrenadores', {}).subscribe();

    const req = httpMock.expectOne('/api/users/entrenadores');
    expect(req.request.headers.get('Authorization')).toBe('Bearer token-entrenador');
    req.flush({});
  });

  it('HU-005 (CA-005.3 / E15): ante 401 en ruta protegida alerta, cierra sesión y redirige a /login', () => {
    http.post('/api/users/entrenadores', {}).subscribe({ error: () => undefined });

    const req = httpMock.expectOne('/api/users/entrenadores');
    req.flush({ message: 'Token no provisto.' }, { status: 401, statusText: 'Unauthorized' });

    expect(window.alert).toHaveBeenCalled();
    expect(authStateMock.logout).toHaveBeenCalledTimes(1);
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('HU-005 (CA-005.2): ante 403 por rol sin permisos alerta y redirige al menú del rol', () => {
    authStateMock.getCurrentUser.mockReturnValue({
      id: '2',
      email: 'tomas@mail.com',
      role: 'CLIENTE',
    });

    http.post('/api/users/entrenadores', {}).subscribe({ error: () => undefined });

    const req = httpMock.expectOne('/api/users/entrenadores');
    req.flush(
      { message: 'No tienes permisos para registrar entrenadores.' },
      { status: 403, statusText: 'Forbidden' },
    );

    expect(window.alert).toHaveBeenCalled();
    expect(authStateMock.logout).not.toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/menu-cliente']);
  });

  it('HU-004 (CA-004.4): en /auth/login no intercepta el 403 de cuenta pendiente de activación', () => {
    http.post('/api/auth/login', {}).subscribe({ error: () => undefined });

    const req = httpMock.expectOne('/api/auth/login');
    req.flush(
      {
        message:
          'Usuario pendiente de activación por un entrenador, consultar personalmente en el gimnasio',
      },
      { status: 403, statusText: 'Forbidden' },
    );

    expect(window.alert).not.toHaveBeenCalled();
    expect(authStateMock.logout).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });
});
