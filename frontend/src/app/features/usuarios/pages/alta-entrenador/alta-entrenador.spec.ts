import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { environment } from '../../../../../environments/environment';
import { AltaEntrenador } from './alta-entrenador';

describe('HU-005: AltaEntrenador (frontend)', () => {
  let component: AltaEntrenador;
  let fixture: ComponentFixture<AltaEntrenador>;
  let httpMock: HttpTestingController;
  const endpoint = `${environment.apiBaseUrl.replace(/\/+$/, '')}/users/entrenadores`;

  const completarFormularioValido = (overrides: Partial<Record<string, string>> = {}) => {
    component.form.setValue({
      email: 'Lucia@Mail.COM',
      nombre: ' Lucia ',
      apellido: ' Mendez ',
      dni: ' 37654321 ',
      password: 'Password123',
      passwordConfirm: 'Password123',
      ...overrides,
    });
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AltaEntrenador],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(AltaEntrenador);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    await fixture.whenStable();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('crea la pantalla con el formulario inicialmente invalido', () => {
    expect(component).toBeTruthy();
    expect(component.form.invalid).toBe(true);
  });

  it('Escenario 1: envia POST /users/entrenadores con datos normalizados, limpia el formulario y muestra exito', () => {
    completarFormularioValido();

    component.onSubmit();

    const req = httpMock.expectOne(endpoint);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      email: 'lucia@mail.com',
      nombre: 'Lucia',
      apellido: 'Mendez',
      dni: '37654321',
      password: 'Password123',
    });

    req.flush(
      {
        id: 15,
        nombre: 'Lucia',
        apellido: 'Mendez',
        dni: '37654321',
        email: 'lucia@mail.com',
        role: 'ENTRENADOR',
        estado: 'activo',
        planEntrenamientoId: null,
      },
      { status: 201, statusText: 'Created' },
    );

    expect(component.loading()).toBe(false);
    expect(component.errorMessage()).toBe('');
    expect(component.successMessage()).toBe('Entrenador registrado. Ya puede iniciar sesión.');
    expect(component.form.getRawValue()).toEqual({
      email: '',
      nombre: '',
      apellido: '',
      dni: '',
      password: '',
      passwordConfirm: '',
    });
  });

  it('Escenario 5: bloquea el envio si faltan campos o las contraseñas no coinciden', () => {
    component.onSubmit();
    httpMock.expectNone(endpoint);
    expect(component.errorMessage()).toBe('Completa todos los campos obligatorios correctamente.');

    completarFormularioValido({ passwordConfirm: 'Distinta123' });
    component.onSubmit();
    httpMock.expectNone(endpoint);
    expect(component.errorMessage()).toBe('Las contraseñas no coinciden.');
  });

  it('Escenario 4: muestra el mensaje del backend ante error 409 por email duplicado', () => {
    completarFormularioValido({ email: 'sofia@mail.com' });

    component.onSubmit();

    const req = httpMock.expectOne(endpoint);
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

  it('Escenarios 5 y 6: muestra los mensajes de validacion 400 del backend', () => {
    completarFormularioValido({ nombre: "' OR 1=1 --", dni: '123' });

    component.onSubmit();

    const req = httpMock.expectOne(endpoint);
    req.flush(
      {
        statusCode: 400,
        error: 'Bad Request',
        message: [
          'El nombre solo puede contener letras, espacios, apostrofes y guiones.',
          'El DNI debe tener 7 u 8 digitos, sin puntos.',
        ],
      },
      { status: 400, statusText: 'Bad Request' },
    );

    expect(component.loading()).toBe(false);
    expect(component.errorMessage()).toBe(
      'El nombre solo puede contener letras, espacios, apostrofes y guiones. El DNI debe tener 7 u 8 digitos, sin puntos.',
    );
  });
});
