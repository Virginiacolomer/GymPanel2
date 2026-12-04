import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { environment } from '../../../environments/environment';
import { AuthService, LoginResponse, RegisterUserRequest } from './auth.service';

describe('HU-004 / HU-005: AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;
  const apiBaseUrl = environment.apiBaseUrl.replace(/\/+$/, '');

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  describe('HU-004: register (CU4)', () => {
    it('CA-004.1: envía POST /users con los datos del cliente y devuelve la respuesta sin contraseña', () => {
      const payload: RegisterUserRequest = {
        email: 'tomas@mail.com',
        nombre: 'Tomas',
        apellido: 'Ferreyra',
        dni: '38123456',
        password: 'Password123',
        dias_semana: 3,
      };

      let respuesta: unknown;
      service.register(payload).subscribe((res) => {
        respuesta = res;
      });

      const req = httpMock.expectOne(`${apiBaseUrl}/users`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(payload);

      req.flush(
        {
          id: 1,
          nombre: 'Tomas',
          apellido: 'Ferreyra',
          dni: '38123456',
          email: 'tomas@mail.com',
          role: 'CLIENTE',
          estado: 'creado',
          planEntrenamientoId: null,
        },
        { status: 201, statusText: 'Created' },
      );

      expect(respuesta).toEqual({
        id: 1,
        nombre: 'Tomas',
        apellido: 'Ferreyra',
        dni: '38123456',
        email: 'tomas@mail.com',
        role: 'CLIENTE',
        estado: 'creado',
        planEntrenamientoId: null,
      });
    });

    it('CA-004.2: propaga el error 409 cuando el email ya está registrado', () => {
      let status = 0;
      service
        .register({
          email: 'duplicado@mail.com',
          nombre: 'Tomas',
          apellido: 'Ferreyra',
          dni: '38123456',
          password: 'Password123',
        })
        .subscribe({
          error: (err: { status: number }) => {
            status = err.status;
          },
        });

      const req = httpMock.expectOne(`${apiBaseUrl}/users`);
      req.flush(
        { message: 'El correo electronico ya esta registrado.' },
        { status: 409, statusText: 'Conflict' },
      );

      expect(status).toBe(409);
    });
  });

  describe('HU-004 / HU-005: login', () => {
    it('HU-005 (CA-005.1): envía POST /auth/login y devuelve accessToken y usuario ENTRENADOR', () => {
      let respuesta: LoginResponse | undefined;
      service
        .login({ email: 'lucia@mail.com', password: 'Password123' })
        .subscribe((res) => {
          respuesta = res;
        });

      const req = httpMock.expectOne(`${apiBaseUrl}/auth/login`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({
        email: 'lucia@mail.com',
        password: 'Password123',
      });

      req.flush({
        accessToken: 'jwt-token',
        user: {
          id: '15',
          email: 'lucia@mail.com',
          nombre: 'Lucia',
          apellido: 'Mendez',
          role: 'ENTRENADOR',
          dni: '37654321',
        },
      });

      expect(respuesta?.accessToken).toBe('jwt-token');
      expect(respuesta?.user.role).toBe('ENTRENADOR');
    });

    it('HU-004 (CA-004.4): propaga error 403 cuando el cliente permanece en estado CREADO', () => {
      let status = 0;
      let mensaje = '';
      service
        .login({ email: 'tomas@mail.com', password: 'Password123' })
        .subscribe({
          error: (err: { status: number; error: { message?: string } }) => {
            status = err.status;
            mensaje = err.error?.message ?? '';
          },
        });

      const req = httpMock.expectOne(`${apiBaseUrl}/auth/login`);
      req.flush(
        {
          message:
            'Usuario pendiente de activación por un entrenador, consultar personalmente en el gimnasio',
        },
        { status: 403, statusText: 'Forbidden' },
      );

      expect(status).toBe(403);
      expect(mensaje).toContain('pendiente de activación');
    });
  });
});
