import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  provideRouter,
} from '@angular/router';
import { vi } from 'vitest';
import { AuthStateService } from '../services/auth-state.service';
import { authGuard } from './auth.guard';

describe('HU-005: authGuard (acceso a alta de entrenador)', () => {
  let router: Router;
  let authStateMock: {
    isLoggedIn: ReturnType<typeof vi.fn>;
    getCurrentUser: ReturnType<typeof vi.fn>;
  };

  const routeEntrenador = {
    data: { role: 'ENTRENADOR' },
  } as unknown as ActivatedRouteSnapshot;
  const fakeState = {} as RouterStateSnapshot;

  beforeEach(() => {
    authStateMock = {
      isLoggedIn: vi.fn(),
      getCurrentUser: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthStateService, useValue: authStateMock },
      ],
    });

    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    vi.spyOn(window, 'alert').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('Escenario 3 (E15): bloquea y redirige a /login si el usuario no inició sesión', () => {
    authStateMock.isLoggedIn.mockReturnValue(false);

    const allowed = TestBed.runInInjectionContext(() =>
      authGuard(routeEntrenador, fakeState),
    );

    expect(allowed).toBe(false);
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('Escenario 2: bloquea a un usuario autenticado con rol CLIENTE', () => {
    authStateMock.isLoggedIn.mockReturnValue(true);
    authStateMock.getCurrentUser.mockReturnValue({
      id: 2,
      email: 'tomas@mail.com',
      role: 'CLIENTE',
    });

    const allowed = TestBed.runInInjectionContext(() =>
      authGuard(routeEntrenador, fakeState),
    );

    expect(allowed).toBe(false);
    expect(router.navigate).toHaveBeenCalledWith(['/']);
  });

  it('Escenario 1: permite el acceso a un usuario autenticado con rol ENTRENADOR', () => {
    authStateMock.isLoggedIn.mockReturnValue(true);
    authStateMock.getCurrentUser.mockReturnValue({
      id: 1,
      email: 'martin@mail.com',
      role: 'ENTRENADOR',
    });

    const allowed = TestBed.runInInjectionContext(() =>
      authGuard(routeEntrenador, fakeState),
    );

    expect(allowed).toBe(true);
    expect(router.navigate).not.toHaveBeenCalled();
  });
});
