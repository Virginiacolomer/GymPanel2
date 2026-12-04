import { Inject, Injectable } from '@nestjs/common';
import {
  DatosPlanPorDias,
  PlanEntrenamiento,
} from '../domain/plan-entrenamiento';
import { AsignacionDePlan } from '../domain/asignacion-de-plan';
import { Prescripcion } from '../domain/prescripcion';
import {
  EJERCICIOS_QUERY,
  type EjerciciosQuery,
} from '../../ejercicios/contrato';
import {
  EjercicioRepetidoEnPlanError,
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

export interface DatosCrearYAsignarPlan {
  clienteId: number;
  nombre: string;
  descripcion?: string;
  dias: Array<{
    numeroDia: number;
    ejercicios: Array<{
      ejercicioId: number;
      series: number;
      repeticiones: number;
      cargaKg: number | null;
    }>;
  }>;
}

export interface PlanCreadoYAsignado {
  planId: number;
  clienteId: number;
  plan: PlanEntrenamiento;
}

// CU6: el entrenador arma el plan de un cliente por dias y se lo asigna en la
// misma operacion. Orden (AGENTS 3.5): primero lo que depende de otros
// contextos (el cliente existe y esta activo), despues las reglas del plan
// (R6 al construirlo) y recien al final se guarda. El plan anterior del
// cliente pasa a REEMPLAZADO (R10, E16).
@Injectable()
export class CrearYAsignarPlan {
  constructor(
    @Inject(CLIENTES_DE_PLANES)
    private readonly clientes: ClientesDePlanes,
    @Inject(UNIDAD_DE_TRABAJO_PLANES)
    private readonly unidadDeTrabajo: UnidadDeTrabajoPlanes,
    @Inject(EJERCICIOS_QUERY)
    private readonly ejercicios: EjerciciosQuery,
  ) {}

  async ejecutar(datos: DatosCrearYAsignarPlan): Promise<PlanCreadoYAsignado> {
    const cliente = await this.clientes.buscar(datos.clienteId);
    if (!cliente) {
      throw new UsuarioNoEncontradoError(datos.clienteId);
    }
    AsignacionDePlan.verificarQuePuedeRecibirPlan(cliente);

    const plan = await this.armarPlan(datos);
    plan.verificarDiasDelCliente(cliente);

    // Guardar el plan, reemplazar el vigente y asignar el nuevo es una sola
    // operacion (CA-006.3: si algo falla no se guarda nada), con el cliente
    // bloqueado para que dos asignaciones simultaneas no choquen (R10).
    const planId = await this.unidadDeTrabajo.paraCliente(
      cliente.id,
      async (repos) => {
        const id = await repos.planes.agregar(plan);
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

    return { planId, clienteId: cliente.id, plan };
  }

  // R6 / E5: si un ejercicio se repite, el mensaje lo nombra como en el
  // catalogo ("El ejercicio "SENTADILLA" ya está en el plan.").
  private async armarPlan(
    datos: DatosCrearYAsignarPlan,
  ): Promise<PlanEntrenamiento> {
    try {
      return PlanEntrenamiento.crearPersonalizado(this.aDatosDelPlan(datos));
    } catch (error) {
      if (error instanceof EjercicioRepetidoEnPlanError) {
        const nombre = await this.ejercicios.buscarNombrePorId(
          error.ejercicioId,
        );
        throw new EjercicioRepetidoEnPlanError(
          error.ejercicioId,
          nombre ?? undefined,
        );
      }
      throw error;
    }
  }

  private aDatosDelPlan(datos: DatosCrearYAsignarPlan): DatosPlanPorDias {
    return {
      nombre: datos.nombre,
      descripcion: datos.descripcion,
      dias: datos.dias.map((dia) => ({
        numeroDia: dia.numeroDia,
        ejercicios: dia.ejercicios.map((ejercicio) => ({
          ejercicioId: ejercicio.ejercicioId,
          prescripcion: Prescripcion.crear(
            ejercicio.series,
            ejercicio.repeticiones,
            ejercicio.cargaKg,
          ),
        })),
      })),
    };
  }
}
