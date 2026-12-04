import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { timeout } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import {
  CrearYAsignarPlanRequest,
  CreatePlanEntrenamientoRequest,
  DiaPlanRequest,
  DiaPlanResponse,
  EjercicioPlanificadoRequest,
  EjercicioPlanificadoResponse,
  PlanCreadoYAsignadoResponse,
  PlanEntrenamientoResponse,
  UserEditedPlanResponse,
  UserPlanResponse,
} from '../models/plan.model';

export type {
  CrearYAsignarPlanRequest,
  CreatePlanEntrenamientoRequest,
  DiaPlanRequest,
  DiaPlanResponse,
  EjercicioPlanificadoRequest,
  EjercicioPlanificadoResponse,
  PlanCreadoYAsignadoResponse,
  PlanEntrenamientoResponse,
  UserEditedPlanResponse,
  UserPlanResponse,
};

@Injectable({ providedIn: 'root' })
export class PlanService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = environment.apiBaseUrl.replace(/\/+$/, '');

  // CU6 (HU-006): crea un plan personalizado por dias con prescripciones y lo
  // asigna como unico Plan Vigente al cliente activo (POST /planes).
  crearYAsignarPlan(
    payload: CrearYAsignarPlanRequest,
  ): Observable<PlanCreadoYAsignadoResponse> {
    return this.http
      .post<PlanCreadoYAsignadoResponse>(`${this.apiBaseUrl}/planes`, payload)
      .pipe(timeout(15000));
  }

  createPlan(payload: CreatePlanEntrenamientoRequest): Observable<unknown> {
    return this.http.post(`${this.apiBaseUrl}/plan-entrenamiento`, payload).pipe(timeout(35000));
  }

  // CU7 (HU-007): consulta el plan vigente del cliente autenticado.
  getMyPlan(): Observable<UserPlanResponse> {
    return this.http.get<UserPlanResponse>(`${this.apiBaseUrl}/plan-entrenamiento/mio`);
  }

  getPlanByUserId(userId: number | string): Observable<UserPlanResponse> {
    return this.http.get<UserPlanResponse>(`${this.apiBaseUrl}/plan-entrenamiento/usuario/${userId}`);
  }

  getAllPlans(): Observable<PlanEntrenamientoResponse[]> {
    return this.http.get<PlanEntrenamientoResponse[]>(`${this.apiBaseUrl}/plan-entrenamiento`);
  }

  assignPlanToUser(userId: number, planId: number): Observable<{ message: string }> {
    return this.http
      .patch<{ message: string }>(
        `${this.apiBaseUrl}/plan-entrenamiento/usuario/${userId}/asignar/${planId}`,
        {},
      )
      .pipe(timeout(10000));
  }

  updatePlanForUser(
    userId: number,
    payload: CreatePlanEntrenamientoRequest,
  ): Observable<UserEditedPlanResponse> {
    return this.http
      .patch<UserEditedPlanResponse>(
        `${this.apiBaseUrl}/plan-entrenamiento/usuario/${userId}/editar`,
        payload,
      )
      .pipe(timeout(15000));
  }
}
