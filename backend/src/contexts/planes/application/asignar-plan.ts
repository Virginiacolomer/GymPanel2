import { Inject, Injectable } from '@nestjs/common';
import {
  PLAN_ENTRENAMIENTO_REPOSITORY,
  PlanEntrenamientoRepository,
} from '../domain/plan-entrenamiento.repository';
import {
  ASIGNACION_DE_PLAN_REPOSITORY,
  AsignacionDePlanRepository,
} from '../domain/asignacion-de-plan.repository';
import { AsignacionDePlan } from '../domain/asignacion-de-plan';
import {
  PlanNoEncontradoError,
  UsuarioNoEncontradoError,
} from '../domain/errores-planes';
import {
  CLIENTES_DE_PLANES,
  ClientesDePlanes,
} from './puertos/clientes-de-planes';

// Asignar un plan existente (por ejemplo una plantilla) a un cliente. El plan
// que tenia pasa a REEMPLAZADO (R10, E16). R4 tambien vale para plantillas.
@Injectable()
export class AsignarPlan {
  constructor(
    @Inject(PLAN_ENTRENAMIENTO_REPOSITORY)
    private readonly planes: PlanEntrenamientoRepository,
    @Inject(ASIGNACION_DE_PLAN_REPOSITORY)
    private readonly asignaciones: AsignacionDePlanRepository,
    @Inject(CLIENTES_DE_PLANES)
    private readonly clientes: ClientesDePlanes,
  ) {}

  async ejecutar(userId: number, planId: number): Promise<{ message: string }> {
    const cliente = await this.clientes.buscar(userId);
    if (!cliente) {
      throw new UsuarioNoEncontradoError(userId);
    }

    const plan = await this.planes.buscarPorId(planId);
    if (!plan) {
      throw new PlanNoEncontradoError(planId);
    }
    plan.verificarDiasDelCliente(cliente);

    const vigente = await this.asignaciones.buscarVigente(userId);
    await this.asignaciones.registrar(
      AsignacionDePlan.reasignar(cliente, vigente, planId, new Date()),
    );

    return { message: 'Plan asignado correctamente' };
  }
}
