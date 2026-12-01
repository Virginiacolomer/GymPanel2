import { Inject, Injectable } from '@nestjs/common';
import {
  PLAN_ENTRENAMIENTO_REPOSITORY,
  PlanEntrenamientoRepository,
} from '../domain/plan-entrenamiento.repository';
import { AsignacionDePlan } from '../domain/asignacion-de-plan';
import {
  PlanNoEncontradoError,
  UsuarioNoEncontradoError,
} from '../domain/errores-planes';
import {
  CLIENTES_DE_PLANES,
  ClientesDePlanes,
} from './puertos/clientes-de-planes';
import {
  UNIDAD_DE_TRABAJO_PLANES,
  UnidadDeTrabajoPlanes,
} from './puertos/unidad-de-trabajo-planes';

// Asignar un plan existente (por ejemplo una plantilla) a un cliente. El plan
// que tenia pasa a REEMPLAZADO (R10, E16). R4 tambien vale para plantillas.
@Injectable()
export class AsignarPlan {
  constructor(
    @Inject(PLAN_ENTRENAMIENTO_REPOSITORY)
    private readonly planes: PlanEntrenamientoRepository,
    @Inject(CLIENTES_DE_PLANES)
    private readonly clientes: ClientesDePlanes,
    @Inject(UNIDAD_DE_TRABAJO_PLANES)
    private readonly unidadDeTrabajo: UnidadDeTrabajoPlanes,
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

    // El vigente se lee dentro de la unidad de trabajo, con el cliente
    // bloqueado: una asignacion simultanea no puede cambiarlo en el medio.
    await this.unidadDeTrabajo.paraCliente(cliente.id, async (repos) => {
      const vigente = await repos.asignaciones.buscarVigente(cliente.id);
      await repos.asignaciones.registrar(
        AsignacionDePlan.reasignar(cliente, vigente, planId, new Date()),
      );
    });

    return { message: 'Plan asignado correctamente' };
  }
}
