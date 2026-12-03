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

// Respaldo temporal para mostrar descripciones en Mi Plan mientras el endpoint
// heredado GET /plan-entrenamiento/grupos-musculares no exponga `descripcion`.
// Siempre prevalece la descripción real enviada por el backend.
export const DESCRIPCIONES_FALLBACK: Readonly<Record<string, string>> = {
  'ADUCCION EN MAQUINA': 'Trabajo localizado de aductores controlando el cierre y el retorno.',
  'APERTURA HORIZONTAL EN TRX': 'Apertura en suspensión para pectoral y estabilidad del core.',
  'BICEPS EN MAQUINA': 'Flexión de codos guiada para aislar bíceps sin balanceo.',
  'CURL CON BARRA W': 'Flexión de bíceps con agarre ergonómico reduciendo tensión en muñecas.',
  'CURL DE BICEPS': 'Flexión alterna o simultánea manteniendo los codos fijos al torso.',
  DOMINADAS: 'Tracción vertical de tren superior enfocada en dorsales y bíceps.',
  'ELEVACION DE TALONES': 'Extensión de tobillo con pausa arriba para fortalecer gemelos.',
  'PRESS DE BANCA': 'Empuje horizontal para pectoral mayor, deltoides anterior y tríceps.',
  'PRESS BANCA PLANO': 'Empuje horizontal para pectoral mayor, deltoides anterior y tríceps.',
  'PRESS MILITAR': 'Empuje vertical por encima de la cabeza para deltoides y tríceps.',
  SENTADILLA: 'Compuesto de tren inferior priorizando profundidad y espalda neutra.',
  'SENTADILLA HACK': 'Empuje guiado de piernas con énfasis en cuádriceps.',
  'PESO MUERTO': 'Bisagra de cadera para cadena posterior: isquios, glúteos y espalda baja.',
  'PESO MUERTO RUMANO': 'Bisagra controlada enfatizando el estiramiento de isquiotibiales y glúteos.',
  'REMO CON BARRA': 'Tracción horizontal llevando la barra al abdomen con espalda firme.',
  'JALON AL PECHO': 'Tracción vertical en polea llevando la barra hacia la parte superior del pecho.',
  'HIP THRUST': 'Extensión de cadera con espalda apoyada para máxima activación de glúteos.',
  'PRENSA INCLINADA': 'Empuje de piernas en plataforma manteniendo la zona lumbar apoyada.',
  'FONDOS EN PARALELAS': 'Empuje vertical con peso corporal para tríceps y porción inferior del pectoral.',
  'PLANCHA ABDOMINAL': 'Isometría de zona media manteniendo alineados hombros, cadera y tobillos.',
  ZANCADAS: 'Trabajo unilateral de piernas para equilibrio, glúteos y cuádriceps.',
};

function normalizarNombreEjercicio(nombre: string): string {
  return nombre
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase();
}

export function resolverDescripcionEjercicio(
  nombre: string,
  descripcionBackend?: string | null,
): string | null {
  const real = descripcionBackend?.trim();
  if (real) {
    return real;
  }
  const clave = normalizarNombreEjercicio(nombre);
  return DESCRIPCIONES_FALLBACK[clave] ?? null;
}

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

  resolverDescripcionEjercicio(
    nombre: string,
    descripcionBackend?: string | null,
  ): string | null {
    return resolverDescripcionEjercicio(nombre, descripcionBackend);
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
