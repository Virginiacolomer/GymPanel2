import { Inject, Injectable } from '@nestjs/common';
import {
  PLAN_ENTRENAMIENTO_REPOSITORY,
  PlanEntrenamientoRepository,
} from '../domain/plan-entrenamiento.repository';
import {
  ASIGNACION_DE_PLAN_REPOSITORY,
  AsignacionDePlanRepository,
} from '../domain/asignacion-de-plan.repository';
import { PlanVigente, PlanesQuery } from './puertos/planes.query';

// Implementacion de PlanesQuery: el plan VIGENTE del cliente (asignacion_plan)
// con sus dias y ejercicios planificados.
@Injectable()
export class ConsultarPlanVigente implements PlanesQuery {
  estaEjercicioEnUso(ejercicioId: number): Promise<boolean> {
    return this.planes.estaEjercicioEnUso(ejercicioId);
  }
  constructor(
    @Inject(PLAN_ENTRENAMIENTO_REPOSITORY)
    private readonly planes: PlanEntrenamientoRepository,
    @Inject(ASIGNACION_DE_PLAN_REPOSITORY)
    private readonly asignaciones: AsignacionDePlanRepository,
  ) {}

  async buscarPlanVigente(clienteId: number): Promise<PlanVigente | null> {
    const vigente = await this.asignaciones.buscarVigente(clienteId);
    if (!vigente) {
      return null;
    }
    const plan = await this.planes.buscarPorId(vigente.planId);
    if (!plan) {
      return null;
    }

    return {
      planId: vigente.planId,
      nombre: plan.nombre,
      cantidadDias: plan.semana.cantidadDias,
      dias: plan.semana.dias().map((dia) => ({
        numeroDia: dia.numeroDia,
        ejercicios: dia.ejercicios.map(({ ejercicioId, prescripcion }) => ({
          ejercicioId,
          series: prescripcion?.series ?? null,
          repeticiones: prescripcion?.repeticiones ?? null,
          cargaKg: prescripcion?.cargaKg ?? null,
        })),
      })),
    };
  }
}
