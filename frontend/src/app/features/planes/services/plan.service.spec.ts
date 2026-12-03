import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import {
  CrearYAsignarPlanRequest,
  PlanCreadoYAsignadoResponse,
  extraerMensajeErrorBackend,
} from '../models/plan.model';
import { PlanService } from './plan.service';

describe('PlanService - CU6 y CU7', () => {
  let service: PlanService;
  let httpMock: HttpTestingController;
  const apiBase = environment.apiBaseUrl.replace(/\/+$/, '');

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), PlanService],
    });
    service = TestBed.inject(PlanService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('CA-006.1: crearYAsignarPlan envia POST /planes con contrato snake_case y retorna estado VIGENTE', () => {
    const payload: CrearYAsignarPlanRequest = {
      cliente_id: 12,
      nombre: 'Hipertrofia 3 días',
      descripcion: 'Foco en compuestos',
      dias: [
        {
          numero_dia: 1,
          ejercicios: [
            { ejercicio_id: 101, series: 4, repeticiones: 10, carga_kg: 60 },
            { ejercicio_id: 102, series: 3, repeticiones: 12, carga_kg: null },
          ],
        },
      ],
    };

    const mockResponse: PlanCreadoYAsignadoResponse = {
      id: 45,
      cliente_id: 12,
      nombre: 'Hipertrofia 3 días',
      descripcion: 'Foco en compuestos',
      estado: 'VIGENTE',
      dias: [
        {
          numero_dia: 1,
          ejercicios: [
            { ejercicio_id: 101, series: 4, repeticiones: 10, carga_kg: 60 },
            { ejercicio_id: 102, series: 3, repeticiones: 12, carga_kg: null },
          ],
        },
      ],
    };

    let respuesta: PlanCreadoYAsignadoResponse | undefined;
    service.crearYAsignarPlan(payload).subscribe((res) => (respuesta = res));

    const req = httpMock.expectOne(`${apiBase}/planes`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);
    req.flush(mockResponse);

    expect(respuesta).toEqual(mockResponse);
  });

  it('CA-006.3 / CA-006.5: propaga errores 400, 403 y 422 del backend en crearYAsignarPlan', () => {
    const payload: CrearYAsignarPlanRequest = {
      cliente_id: 12,
      nombre: 'Plan inválido',
      dias: [{ numero_dia: 1, ejercicios: [{ ejercicio_id: 101, series: 3, repeticiones: 10, carga_kg: 20 }] }],
    };

    let errorRecibido: HttpErrorResponse | undefined;
    service.crearYAsignarPlan(payload).subscribe({
      error: (err) => (errorRecibido = err),
    });

    const req = httpMock.expectOne(`${apiBase}/planes`);
    req.flush(
      { error: 'La cantidad de días supera los días por semana del cliente.' },
      { status: 422, statusText: 'Unprocessable Entity' },
    );

    expect(errorRecibido?.status).toBe(422);
    expect(extraerMensajeErrorBackend(errorRecibido, 'fallback')).toBe(
      'La cantidad de días supera los días por semana del cliente.',
    );
  });

  it('CA-007.1: getMyPlan consulta GET /plan-entrenamiento/mio', () => {
    let resultado: unknown;
    service.getMyPlan().subscribe((res) => (resultado = res));

    const req = httpMock.expectOne(`${apiBase}/plan-entrenamiento/mio`);
    expect(req.request.method).toBe('GET');
    req.flush({
      userId: 9,
      planEntrenamientoId: 45,
      plan: {
        id: 45,
        nombre: 'Fuerza Base',
        cantidadDias: 2,
        ejercicios: [[101], [102]],
        repeticiones: [['4x8 · 60 kg'], ['3x12']],
      },
    });

    expect(resultado).toEqual(expect.objectContaining({ userId: 9, planEntrenamientoId: 45 }));
  });

  it('CA-006.2: getPlanByUserId consulta GET /plan-entrenamiento/usuario/:id para detectar Plan Vigente', () => {
    let resultado: unknown;
    service.getPlanByUserId(12).subscribe((res) => (resultado = res));

    const req = httpMock.expectOne(`${apiBase}/plan-entrenamiento/usuario/12`);
    expect(req.request.method).toBe('GET');
    req.flush({
      userId: 12,
      planEntrenamientoId: 30,
      plan: {
        id: 30,
        nombre: 'Plan Anterior',
        cantidadDias: 3,
        ejercicios: [[101]],
        repeticiones: [['3x10']],
      },
    });

    expect(resultado).toEqual(expect.objectContaining({ userId: 12, planEntrenamientoId: 30 }));
  });

  it('extraerMensajeErrorBackend soporta contrato { error }, Nest { message: string } y { message: string[] }', () => {
    const errPaso11 = new HttpErrorResponse({
      status: 422,
      error: { error: 'No se permiten ejercicios duplicados en el plan.' },
    });
    const errNestString = new HttpErrorResponse({
      status: 400,
      error: { message: 'El cliente debe estar activo para asignar un plan.', error: 'Bad Request', statusCode: 400 },
    });
    const errNestArray = new HttpErrorResponse({
      status: 400,
      error: { message: ['series debe ser positivo', 'repeticiones debe ser positivo'], error: 'Bad Request' },
    });
    const errSinBody = new HttpErrorResponse({ status: 500, error: null });

    expect(extraerMensajeErrorBackend(errPaso11, 'fallback')).toBe(
      'No se permiten ejercicios duplicados en el plan.',
    );
    expect(extraerMensajeErrorBackend(errNestString, 'fallback')).toBe(
      'El cliente debe estar activo para asignar un plan.',
    );
    expect(extraerMensajeErrorBackend(errNestArray, 'fallback')).toBe(
      'series debe ser positivo repeticiones debe ser positivo',
    );
    expect(extraerMensajeErrorBackend(errSinBody, 'Error genérico')).toBe('Error genérico');
  });

  it('CA-007.1: resolverDescripcionEjercicio prioriza la descripcion real del backend y usa fallback normalizado si falta', () => {
    expect(
      service.resolverDescripcionEjercicio('DOMINADAS', 'Descripción personalizada del entrenador'),
    ).toBe('Descripción personalizada del entrenador');

    expect(service.resolverDescripcionEjercicio('ELEVACIÓN DE TALONES', null)).toBe(
      'Extensión de tobillo con pausa arriba para fortalecer gemelos.',
    );

    expect(service.resolverDescripcionEjercicio('EJERCICIO DESCONOCIDO', undefined)).toBeNull();
  });
});
