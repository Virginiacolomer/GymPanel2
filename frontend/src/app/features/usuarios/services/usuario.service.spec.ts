import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { UsuarioService } from './usuario.service';

interface RegistrarEntrenadorPayload {
  nombre: string;
  apellido: string;
  dni: string;
  email: string;
  password: string;
}

interface UsuarioServiceConEntrenador extends UsuarioService {
  registrarEntrenador?: (payload: RegistrarEntrenadorPayload) => Observable<unknown>;
}

describe('HU-005: UsuarioService — registrarEntrenador (TDD)', () => {
  let service: UsuarioServiceConEntrenador;
  let httpMock: HttpTestingController;
  const endpoint = `${environment.apiBaseUrl.replace(/\/+$/, '')}/users/entrenadores`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(UsuarioService) as UsuarioServiceConEntrenador;
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('Escenario 1 (CU5): envía POST /users/entrenadores y devuelve el entrenador activo sin contraseña', () => {
    expect(typeof service.registrarEntrenador).toBe('function');

    const payload: RegistrarEntrenadorPayload = {
      nombre: 'Lucia',
      apellido: 'Mendez',
      dni: '37654321',
      email: 'lucia@mail.com',
      password: 'Password123',
    };

    let respuesta: Record<string, unknown> | undefined;
    service.registrarEntrenador!(payload).subscribe((res) => {
      respuesta = res as Record<string, unknown>;
    });

    const req = httpMock.expectOne(endpoint);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);

    req.flush(
      {
        id: 15,
        nombre: 'Lucia',
        apellido: 'Mendez',
        dni: '37654321',
        email: 'lucia@mail.com',
        role: 'ENTRENADOR',
        estado: 'activo',
      },
      { status: 201, statusText: 'Created' },
    );

    expect(respuesta).toEqual({
      id: 15,
      nombre: 'Lucia',
      apellido: 'Mendez',
      dni: '37654321',
      email: 'lucia@mail.com',
      role: 'ENTRENADOR',
      estado: 'activo',
    });
    expect(respuesta).not.toHaveProperty('password');
    expect(respuesta).not.toHaveProperty('passwordHash');
    expect(respuesta).not.toHaveProperty('password_hash');
  });

  it('Escenario 2 y 3: propaga errores 403 (sin permisos) y 401 (no autenticado)', () => {
    expect(typeof service.registrarEntrenador).toBe('function');

    const payload: RegistrarEntrenadorPayload = {
      nombre: 'Coach',
      apellido: 'Test',
      dni: '36111222',
      email: 'coach@mail.com',
      password: 'Password123',
    };

    let statusRecibido = 0;
    service.registrarEntrenador!(payload).subscribe({
      error: (err: { status: number }) => {
        statusRecibido = err.status;
      },
    });

    const req403 = httpMock.expectOne(endpoint);
    req403.flush(
      { message: 'No tienes permisos para registrar entrenadores.' },
      { status: 403, statusText: 'Forbidden' },
    );
    expect(statusRecibido).toBe(403);

    service.registrarEntrenador!(payload).subscribe({
      error: (err: { status: number }) => {
        statusRecibido = err.status;
      },
    });

    const req401 = httpMock.expectOne(endpoint);
    req401.flush(
      { message: 'Token no provisto.' },
      { status: 401, statusText: 'Unauthorized' },
    );
    expect(statusRecibido).toBe(401);
  });

  it('Escenario 4 (E17): propaga error 409 ante email duplicado', () => {
    expect(typeof service.registrarEntrenador).toBe('function');

    let errorBody: { message?: string } | undefined;
    let statusRecibido = 0;

    service
      .registrarEntrenador!({
        nombre: 'Sofia',
        apellido: 'Duplicada',
        dni: '36111225',
        email: 'sofia@mail.com',
        password: 'Password123',
      })
      .subscribe({
        error: (err: { status: number; error: { message?: string } }) => {
          statusRecibido = err.status;
          errorBody = err.error;
        },
      });

    const req = httpMock.expectOne(endpoint);
    req.flush(
      { message: 'El correo electronico ya esta registrado.' },
      { status: 409, statusText: 'Conflict' },
    );

    expect(statusRecibido).toBe(409);
    expect(errorBody?.message).toBe('El correo electronico ya esta registrado.');
  });

  it('Escenarios 5 y 6: propaga error 400 ante datos inválidos o caracteres no permitidos', () => {
    expect(typeof service.registrarEntrenador).toBe('function');

    let errorBody: { message?: string[] } | undefined;
    let statusRecibido = 0;

    service
      .registrarEntrenador!({
        nombre: "' OR 1=1 --",
        apellido: 'Coach',
        dni: '123',
        email: 'correo-invalido',
        password: 'Password123',
      })
      .subscribe({
        error: (err: { status: number; error: { message?: string[] } }) => {
          statusRecibido = err.status;
          errorBody = err.error;
        },
      });

    const req = httpMock.expectOne(endpoint);
    req.flush(
      {
        message: [
          'El nombre solo puede contener letras, espacios, apostrofes y guiones.',
          'El DNI debe tener 7 u 8 digitos, sin puntos.',
        ],
      },
      { status: 400, statusText: 'Bad Request' },
    );

    expect(statusRecibido).toBe(400);
    expect(errorBody?.message).toContain(
      'El nombre solo puede contener letras, espacios, apostrofes y guiones.',
    );
  });
});
