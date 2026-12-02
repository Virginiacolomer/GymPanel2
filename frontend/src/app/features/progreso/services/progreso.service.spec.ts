import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { environment } from '../../../../environments/environment';
import {
  EvaluacionFisicaResponse,
  EvolucionFisicaResponse,
  RegistrarEvaluacionRequest,
} from '../models/evaluacion-fisica.model';
import { ProgresoService } from './progreso.service';

describe('ProgresoService (CU11)', () => {
  let service: ProgresoService;
  let httpMock: HttpTestingController;
  const baseUrl = environment.apiBaseUrl.replace(/\/+$/, '');

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ProgresoService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('consulta GET /clientes/:id/evaluaciones', () => {
    const mock: EvolucionFisicaResponse = {
      evaluaciones: [],
      resumen_evolucion: {
        total_registros: 0,
        peso_actual_kg: null,
        delta_peso_desde_inicio_kg: null,
        delta_peso_ultimo_cambio_kg: null,
        cintura_actual_cm: null,
        delta_cintura_desde_inicio_cm: null,
        masa_magra_actual_kg: null,
        delta_masa_magra_desde_inicio_kg: null,
      },
    };

    let respuesta: EvolucionFisicaResponse | undefined;
    service.obtenerEvolucion(7).subscribe((res) => (respuesta = res));

    const req = httpMock.expectOne(`${baseUrl}/clientes/7/evaluaciones`);
    expect(req.request.method).toBe('GET');
    req.flush(mock);

    expect(respuesta).toEqual(mock);
  });

  it('envia POST /clientes/:id/evaluaciones con payload en snake_case', () => {
    const payload: RegistrarEvaluacionRequest = {
      peso_corporal_kg: 76.8,
      cintura_cm: 82,
      masa_magra_kg: 63.4,
      notas: 'Control mensual',
    };
    const mockRes: EvaluacionFisicaResponse = {
      id: 3,
      cliente_id: 7,
      fecha: '2026-11-20T18:00:00.000Z',
      peso_corporal_kg: 76.8,
      cintura_cm: 82,
      masa_magra_kg: 63.4,
      notas: 'Control mensual',
    };

    let respuesta: EvaluacionFisicaResponse | undefined;
    service.registrarEvaluacion(7, payload).subscribe((res) => (respuesta = res));

    const req = httpMock.expectOne(`${baseUrl}/clientes/7/evaluaciones`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);
    req.flush(mockRes);

    expect(respuesta).toEqual(mockRes);
  });
});
