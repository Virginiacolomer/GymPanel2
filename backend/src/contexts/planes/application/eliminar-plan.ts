import { Inject, Injectable } from '@nestjs/common';
import {
  PLAN_ENTRENAMIENTO_REPOSITORY,
  PlanEntrenamientoRepository,
} from '../domain/plan-entrenamiento.repository';
import { PlanNoEncontradoError } from '../domain/errores-planes';
import {
  ASIGNACION_DE_PLAN_REPOSITORY,
  AsignacionDePlanRepository,
} from '../domain/asignacion-de-plan.repository';

@Injectable()
export class EliminarPlan {
  constructor(
    @Inject(PLAN_ENTRENAMIENTO_REPOSITORY)
    private readonly planes: PlanEntrenamientoRepository,
    @Inject(ASIGNACION_DE_PLAN_REPOSITORY)
    private readonly asignaciones: AsignacionDePlanRepository,
  ) {}

  async ejecutar(id: number): Promise<{ message: string }> {
    const plan = await this.planes.buscarPorId(id);
    if (!plan) {
      throw new PlanNoEncontradoError(id);
    }

    plan.verificarQueSePuedeEliminar(await this.asignaciones.contarPorPlan(id));

    await this.planes.eliminar(id);
    return { message: 'Plan de entrenamiento eliminado correctamente' };
  }
}
