import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { environment } from '../../../environments/environment';

import { Register } from './register';

describe('HU-004: Register (frontend)', () => {
  let component: Register;
  let fixture: ComponentFixture<Register>;
  let httpMock: HttpTestingController;
  const usersEndpoint = `${environment.apiBaseUrl.replace(/\/+$/, '')}/users`;

  const completarFormularioValido = (
    overrides: Partial<{
      email: string;
      nombre: string;
      apellido: string;
      dni: string;
      password: string;
      passwordConfirm: string;
      diasSemana: 3 | 5 | null;
    }> = {},
  ) => {
    component.form.setValue({
      email: 'Tomas@Mail.COM',
      nombre: ' Tomas ',
      apellido: ' Ferreyra ',
      dni: ' 38123456 ',
      password: 'Password123',
      passwordConfirm: 'Password123',
      diasSemana: 3,
      ...overrides,
    });
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Register],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(Register);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    await fixture.whenStable();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('crea el componente con el formulario de registro inicializado', () => {
    expect(component).toBeTruthy();
    expect(component.form.invalid).toBe(true);
  });

  describe('Escenario 1: Registro exitoso de un nuevo cliente', () => {
    it('envía POST /users con datos normalizados, limpia el formulario e informa activación pendiente', () => {
      completarFormularioValido();

      component.onSubmit();

      const req = httpMock.expectOne(usersEndpoint);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({
        email: 'tomas@mail.com',
        nombre: 'Tomas',
        apellido: 'Ferreyra',
        dni: '38123456',
        password: 'Password123',
        dias_semana: 3,
      });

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

      expect(component.loading()).toBe(false);
      expect(component.errorMessage()).toBe('');
      expect(component.form.getRawValue()).toEqual({
        email: '',
        nombre: '',
        apellido: '',
        dni: '',
        password: '',
        passwordConfirm: '',
        diasSemana: null,
      });
      // CA4 (TDD): el cliente queda en estado CREADO (pendiente de activación),
      // por lo que el mensaje no debe indicarle que ya puede iniciar sesión.
      expect(component.successMessage().toLowerCase()).toContain('pendiente');
    });
  });

  describe('Escenario 2: Rechazo por email duplicado (E17)', () => {
    it('muestra el mensaje devuelto por el backend ante error 409 por email duplicado', () => {
      completarFormularioValido({ email: 'tomas@mail.com' });

      component.onSubmit();

      const req = httpMock.expectOne(usersEndpoint);
      req.flush(
        {
          statusCode: 409,
          error: 'Conflict',
          message: 'El correo electronico ya esta registrado.',
        },
        { status: 409, statusText: 'Conflict' },
      );

      expect(component.loading()).toBe(false);
      expect(component.successMessage()).toBe('');
      expect(component.errorMessage()).toBe('El correo electronico ya esta registrado.');
    });
  });

  describe('Escenario 3: Rechazo por datos obligatorios faltantes o formato inválido', () => {
    it('bloquea el envío si faltan campos obligatorios sin llamar al backend', () => {
      component.onSubmit();

      httpMock.expectNone(usersEndpoint);
      expect(component.errorMessage()).toBe(
        'Completa todos los campos obligatorios correctamente.',
      );
    });

    it('bloquea el envío si el formato del email es inválido sin llamar al backend', () => {
      completarFormularioValido({ email: 'correo-invalido' });

      component.onSubmit();

      httpMock.expectNone(usersEndpoint);
      expect(component.errorMessage()).toBe(
        'Completa todos los campos obligatorios correctamente.',
      );
    });

    it('bloquea el envío si las contraseñas no coinciden sin llamar al backend', () => {
      completarFormularioValido({ passwordConfirm: 'OtraClave123' });

      component.onSubmit();

      httpMock.expectNone(usersEndpoint);
      expect(component.errorMessage()).toBe('Las contraseñas no coinciden.');
    });

    it('muestra el mensaje de validación devuelto por el backend ante un 400', () => {
      completarFormularioValido();

      component.onSubmit();

      const req = httpMock.expectOne(usersEndpoint);
      req.flush(
        {
          statusCode: 400,
          error: 'Bad Request',
          message: ['La contrasena debe tener al menos 6 caracteres.'],
        },
        { status: 400, statusText: 'Bad Request' },
      );

      expect(component.loading()).toBe(false);
      expect(component.errorMessage()).toBe(
        'La contrasena debe tener al menos 6 caracteres.',
      );
    });
  });

  describe('Escenario 5: Caracteres no permitidos (SQLi / XSS)', () => {
    it('muestra el mensaje de validación 400 del backend sin exponer detalles técnicos', () => {
      completarFormularioValido({
        nombre: "' OR 1=1 --",
        apellido: "<script>alert('xss')</script>",
      });

      component.onSubmit();

      const req = httpMock.expectOne(usersEndpoint);
      req.flush(
        {
          statusCode: 400,
          error: 'Bad Request',
          message: 'El nombre solo puede contener letras, espacios, apostrofes y guiones.',
        },
        { status: 400, statusText: 'Bad Request' },
      );

      expect(component.loading()).toBe(false);
      expect(component.errorMessage()).toBe(
        'El nombre solo puede contener letras, espacios, apostrofes y guiones.',
      );
    });
  });
});
