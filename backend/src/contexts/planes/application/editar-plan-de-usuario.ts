import { Inject, Injectable } from '@nestjs/common';
import { DatosPlan, PlanEntrenamiento } from '../domain/plan-entrenamiento';
import { AsignacionDePlan } from '../domain/asignacion-de-plan';
import {
  PlanEditadoNoCreadoError,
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
    @Inject(CLIENTES_DE_PLANES)
    private readonly clientes: ClientesDePlanes,
    @Inject(UNIDAD_DE_TRABAJO_PLANES)
    private readonly unidadDeTrabajo: UnidadDeTrabajoPlanes,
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

    // Guardar la copia y asignarla es una sola operacion: si algo falla no
    // queda una copia sin asignar.
    const copiaId = await this.unidadDeTrabajo.paraCliente(
      cliente.id,
      async (repos) => {
        const id = await repos.planes.agregar(copia);
        if (id === null) {
          throw new PlanEditadoNoCreadoError();
        }
        const vigente = await repos.asignaciones.buscarVigente(cliente.id);
        await repos.asignaciones.registrar(
          AsignacionDePlan.reasignar(cliente, vigente, id, new Date()),
        );
        return id;
      },
    );

    return {
      id: copiaId,
      tipo: 'editado',
      message: 'Plan personalizado del usuario actualizado correctamente',
    };
  }
}
