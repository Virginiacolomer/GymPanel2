import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { environment } from '../../../../environments/environment';
import {
  PlanVigenteParaSesion,
  RegistrarSesionRequest,
  SesionHistorialResponse,
  SesionRegistradaResponse,
} from '../models/sesion.model';
import { SesionService } from './sesion.service';

describe('SesionService', () => {
  let service: SesionService;
  let httpMock: HttpTestingController;
  const baseUrl = environment.apiBaseUrl.replace(/\/+$/, '');

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(SesionService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('consulta GET /sesiones/plan-vigente para precargar el formulario', () => {
    const planMock: PlanVigenteParaSesion = {
      plan_id: 12,
      nombre: 'Fuerza 3 días',
      cantidad_dias: 3,
      dias: [
        {
          numero_dia: 1,
          ejercicios: [
            {
              ejercicio_id: 10,
              nombre: 'Press banca',
              series: 4,
              repeticiones: 8,
              carga_kg: 60,
            },
          ],
        },
      ],
    };

    let respuesta: PlanVigenteParaSesion | undefined;
    service.obtenerPlanVigente().subscribe((plan) => {
      respuesta = plan;
    });

    const req = httpMock.expectOne(`${baseUrl}/sesiones/plan-vigente`);
    expect(req.request.method).toBe('GET');
    req.flush(planMock);

    expect(respuesta).toEqual(planMock);
  });

  it('envía POST /sesiones con el payload en snake_case', () => {
    const payload: RegistrarSesionRequest = {
      dia_plan: 1,
      ejercicios: [
        { ejercicio_id: 10, series: 4, repeticiones: 8, carga_kg: 62.5 },
        { ejercicio_id: 11, series: 3, repeticiones: 12, carga_kg: null },
      ],
    };
    const mockRespuesta: SesionRegistradaResponse = {
      id: 99,
      cliente_id: 7,
      plan_id: 12,
      dia_plan: 1,
      fecha: '2026-12-01T20:00:00.000Z',
      ejercicios: payload.ejercicios,
    };

    let respuesta: SesionRegistradaResponse | undefined;
    service.registrarSesion(payload).subscribe((res) => {
      respuesta = res;
    });

    const req = httpMock.expectOne(`${baseUrl}/sesiones`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);
    req.flush(mockRespuesta);

    expect(respuesta).toEqual(mockRespuesta);
  });

  it('consulta GET /clientes/:id/sesiones con filtro opcional de fechas (CU9)', () => {
    const historialMock: SesionHistorialResponse[] = [
      {
        id: 15,
        cliente_id: 7,
        plan_id: 12,
        dia_plan: 1,
        fecha: '2026-11-20T18:30:00.000Z',
        ejercicios: [
          {
            ejercicio_id: 10,
            nombre: 'SENTADILLA',
            series: 4,
            repeticiones: 8,
            carga_kg: 62.5,
          },
        ],
      },
    ];

    let respuesta: SesionHistorialResponse[] | undefined;
    service
      .obtenerHistorial(7, { desde: '2026-11-01', hasta: '2026-11-30' })
      .subscribe((res) => {
        respuesta = res;
      });

    const req = httpMock.expectOne(
      `${baseUrl}/clientes/7/sesiones?desde=2026-11-01&hasta=2026-11-30`,
    );
    expect(req.request.method).toBe('GET');
    req.flush(historialMock);

    expect(respuesta).toEqual(historialMock);
  });
});
