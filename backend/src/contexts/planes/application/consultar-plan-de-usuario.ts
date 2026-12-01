import { Inject, Injectable } from '@nestjs/common';
import { PlanEntrenamiento } from '../domain/plan-entrenamiento';
import {
  PLAN_ENTRENAMIENTO_REPOSITORY,
  PlanEntrenamientoRepository,
} from '../domain/plan-entrenamiento.repository';
import {
  ASIGNACION_DE_PLAN_REPOSITORY,
  AsignacionDePlanRepository,
} from '../domain/asignacion-de-plan.repository';
import { UsuarioNoEncontradoError } from '../domain/errores-planes';
import {
  CLIENTES_DE_PLANES,
  ClientesDePlanes,
} from './puertos/clientes-de-planes';

export interface PlanDeUsuario {
  planId: number | null;
  plan: PlanEntrenamiento | null;
}

const SIN_PLAN: PlanDeUsuario = { planId: null, plan: null };

// Plan vigente de un cliente (CU7). Dos formas de consultarlo:
// - deUsuario: el admin consulta a otro usuario; 404 si el usuario no existe.
// - delCliente: el cliente consulta el suyo (id del token); si no existe o no
//   tiene plan, responde sin plan en vez de fallar.
@Injectable()
export class ConsultarPlanDeUsuario {
  constructor(
    @Inject(PLAN_ENTRENAMIENTO_REPOSITORY)
    private readonly planes: PlanEntrenamientoRepository,
    @Inject(ASIGNACION_DE_PLAN_REPOSITORY)
    private readonly asignaciones: AsignacionDePlanRepository,
    @Inject(CLIENTES_DE_PLANES)
    private readonly clientes: ClientesDePlanes,
  ) {}

  async deUsuario(userId: number): Promise<PlanDeUsuario> {
    if (!(await this.clientes.buscar(userId))) {
      throw new UsuarioNoEncontradoError(userId);
    }
    return this.planVigente(userId);
  }

  async delCliente(userId: number): Promise<PlanDeUsuario> {
    if (!(await this.clientes.buscar(userId))) {
      return SIN_PLAN;
    }
    return this.planVigente(userId);
  }

  private async planVigente(userId: number): Promise<PlanDeUsuario> {
    const vigente = await this.asignaciones.buscarVigente(userId);
    if (!vigente) {
      return SIN_PLAN;
    }
    const plan = await this.planes.buscarPorId(vigente.planId);
    return { planId: vigente.planId, plan };
  }
}
