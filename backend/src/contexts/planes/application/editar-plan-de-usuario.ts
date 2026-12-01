import { Inject, Injectable } from '@nestjs/common';
import { DatosPlan, PlanEntrenamiento } from '../domain/plan-entrenamiento';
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
  PlanEditadoNoCreadoError,
  UsuarioNoEncontradoError,
} from '../domain/errores-planes';
import {
  CLIENTES_DE_PLANES,
  ClientesDePlanes,
} from './puertos/clientes-de-planes';

export interface PlanDeUsuarioEditadoResultado {
  id: number;
  tipo: 'editado';
  message: string;
}

// Editar el plan de un usuario no toca el plan original: crea una copia
// "editado" con los datos nuevos y se la asigna. El plan anterior queda como
// REEMPLAZADO en su historial (R10).
@Injectable()
export class EditarPlanDeUsuario {
  constructor(
    @Inject(PLAN_ENTRENAMIENTO_REPOSITORY)
    private readonly planes: PlanEntrenamientoRepository,
    @Inject(ASIGNACION_DE_PLAN_REPOSITORY)
    private readonly asignaciones: AsignacionDePlanRepository,
    @Inject(CLIENTES_DE_PLANES)
    private readonly clientes: ClientesDePlanes,
  ) {}

  async ejecutar(
    userId: number,
    datos: DatosPlan,
  ): Promise<PlanDeUsuarioEditadoResultado> {
    const cliente = await this.clientes.buscar(userId);
    if (!cliente) {
      throw new UsuarioNoEncontradoError(userId);
    }
    AsignacionDePlan.verificarQuePuedeRecibirPlan(cliente);

    const copia = PlanEntrenamiento.crearEditado(datos);
    copia.verificarDiasDelCliente(cliente);
    const copiaId = await this.planes.agregar(copia);
    if (copiaId === null) {
      throw new PlanEditadoNoCreadoError();
    }

    const vigente = await this.asignaciones.buscarVigente(userId);
    await this.asignaciones.registrar(
      AsignacionDePlan.reasignar(cliente, vigente, copiaId, new Date()),
    );

    return {
      id: copiaId,
      tipo: 'editado',
      message: 'Plan personalizado del usuario actualizado correctamente',
    };
  }
}
