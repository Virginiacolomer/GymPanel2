import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { timeout } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import {
  FiltroHistorialSesiones,
  PlanVigenteParaSesion,
  RegistrarSesionRequest,
  SesionHistorialResponse,
  SesionRegistradaResponse,
} from '../models/sesion.model';

@Injectable({ providedIn: 'root' })
export class SesionService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = environment.apiBaseUrl.replace(/\/+$/, '');

  obtenerPlanVigente(): Observable<PlanVigenteParaSesion> {
    return this.http
      .get<PlanVigenteParaSesion>(`${this.apiBaseUrl}/sesiones/plan-vigente`)
      .pipe(timeout(15000));
  }

  registrarSesion(payload: RegistrarSesionRequest): Observable<SesionRegistradaResponse> {
    return this.http
      .post<SesionRegistradaResponse>(`${this.apiBaseUrl}/sesiones`, payload)
      .pipe(timeout(15000));
  }

  // CU9: consulta de solo lectura del historial de sesiones de un cliente.
  obtenerHistorial(
    clienteId: number,
    filtro?: FiltroHistorialSesiones,
  ): Observable<SesionHistorialResponse[]> {
    const params: Record<string, string> = {};
    if (filtro?.desde?.trim()) {
      params['desde'] = filtro.desde.trim();
    }
    if (filtro?.hasta?.trim()) {
      params['hasta'] = filtro.hasta.trim();
    }

    return this.http
      .get<SesionHistorialResponse[]>(`${this.apiBaseUrl}/clientes/${clienteId}/sesiones`, {
        params,
      })
      .pipe(timeout(15000));
  }
}
