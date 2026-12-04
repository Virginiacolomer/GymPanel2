import { Inject, Injectable } from '@nestjs/common';
import {
  PLAN_ENTRENAMIENTO_REPOSITORY,
  PlanEntrenamientoRepository,
} from '../domain/plan-entrenamiento.repository';
import {
  ASIGNACION_DE_PLAN_REPOSITORY,
  AsignacionDePlanRepository,
} from '../domain/asignacion-de-plan.repository';
import {
  PlanVigente,
  PlanesQuery,
  UsoEjercicioEnPlanesQuery,
} from './puertos/planes.query';

// Implementacion de los puertos de lectura de Planes: plan VIGENTE del cliente
// (Sesiones, CU8) y consulta de uso de ejercicio en planes (Ejercicios, CU2).
@Injectable()
export class ConsultarPlanVigente
  implements PlanesQuery, UsoEjercicioEnPlanesQuery
{
  constructor(
    @Inject(PLAN_ENTRENAMIENTO_REPOSITORY)
    private readonly planes: PlanEntrenamientoRepository,
    @Inject(ASIGNACION_DE_PLAN_REPOSITORY)
    private readonly asignaciones: AsignacionDePlanRepository,
  ) {}

  estaEjercicioEnUso(ejercicioId: number): Promise<boolean> {
    return this.planes.estaEjercicioEnUso(ejercicioId);
  }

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
