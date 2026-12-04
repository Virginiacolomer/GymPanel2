import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  convertToParamMap,
  provideRouter,
} from '@angular/router';
import { vi } from 'vitest';
import { AuthStateService } from '../services/auth-state.service';
import { publicGuard } from './public.guard';

describe('HU-004 / HU-005: publicGuard', () => {
  let router: Router;
  let authStateMock: {
    isLoggedIn: ReturnType<typeof vi.fn>;
    getCurrentUser: ReturnType<typeof vi.fn>;
    logout: ReturnType<typeof vi.fn>;
  };

  const crearRoute = (queryParams: Record<string, string> = {}) =>
    ({
      queryParamMap: convertToParamMap(queryParams),
    }) as unknown as ActivatedRouteSnapshot;

  const crearState = (url: string) => ({ url }) as RouterStateSnapshot;

  beforeEach(() => {
    authStateMock = {
      isLoggedIn: vi.fn(),
      getCurrentUser: vi.fn(),
      logout: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthStateService, useValue: authStateMock },
      ],
    });

    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    vi.spyOn(router, 'getCurrentNavigation').mockReturnValue(null);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('HU-004: permite el acceso a /register cuando el usuario no inició sesión', () => {
    authStateMock.isLoggedIn.mockReturnValue(false);

    const allowed = TestBed.runInInjectionContext(() =>
      publicGuard(crearRoute(), crearState('/register')),
    );

    expect(allowed).toBe(true);
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('HU-004: redirige a /menu-cliente si un CLIENTE autenticado intenta acceder a /register', () => {
    authStateMock.isLoggedIn.mockReturnValue(true);
    authStateMock.getCurrentUser.mockReturnValue({
      id: '2',
      email: 'tomas@mail.com',
      role: 'CLIENTE',
    });

    const allowed = TestBed.runInInjectionContext(() =>
      publicGuard(crearRoute(), crearState('/register')),
    );

    expect(allowed).toBe(false);
    expect(router.navigate).toHaveBeenCalledWith(['/menu-cliente']);
  });

  it('HU-005: redirige a /menu-entrenador si un ENTRENADOR autenticado intenta acceder a /login', () => {
    authStateMock.isLoggedIn.mockReturnValue(true);
    authStateMock.getCurrentUser.mockReturnValue({
      id: '1',
      email: 'lucia@mail.com',
      role: 'ENTRENADOR',
    });

    const allowed = TestBed.runInInjectionContext(() =>
      publicGuard(crearRoute(), crearState('/login')),
    );

    expect(allowed).toBe(false);
    expect(router.navigate).toHaveBeenCalledWith(['/menu-entrenador']);
  });

  it('HU-005: cierra sesión y permite entrar al inicio si vuelve desde menú con ?fromMenu=1', () => {
    authStateMock.isLoggedIn.mockReturnValue(true);

    const allowed = TestBed.runInInjectionContext(() =>
      publicGuard(crearRoute({ fromMenu: '1' }), crearState('/?fromMenu=1')),
    );

    expect(allowed).toBe(true);
    expect(authStateMock.logout).toHaveBeenCalledTimes(1);
    expect(router.navigate).not.toHaveBeenCalled();
  });
});
