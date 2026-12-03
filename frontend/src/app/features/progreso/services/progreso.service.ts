import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { timeout } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import {
  EvaluacionFisicaResponse,
  EvolucionFisicaResponse,
  RegistrarEvaluacionRequest,
} from '../models/evaluacion-fisica.model';

@Injectable({ providedIn: 'root' })
export class ProgresoService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = environment.apiBaseUrl.replace(/\/+$/, '');

  obtenerEvolucion(clienteId: number): Observable<EvolucionFisicaResponse> {
    return this.http
      .get<EvolucionFisicaResponse>(`${this.apiBaseUrl}/clientes/${clienteId}/evaluaciones`)
      .pipe(timeout(15000));
  }

  registrarEvaluacion(
    clienteId: number,
    payload: RegistrarEvaluacionRequest,
  ): Observable<EvaluacionFisicaResponse> {
    return this.http
      .post<EvaluacionFisicaResponse>(
        `${this.apiBaseUrl}/clientes/${clienteId}/evaluaciones`,
        payload,
      )
      .pipe(timeout(15000));
  }
}
