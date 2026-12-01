import { Inject, Injectable } from '@nestjs/common';
import {
  DatosPlanPorDias,
  PlanEntrenamiento,
} from '../domain/plan-entrenamiento';
import {
  PLAN_ENTRENAMIENTO_REPOSITORY,
  PlanEntrenamientoRepository,
} from '../domain/plan-entrenamiento.repository';
import {
  ASIGNACION_DE_PLAN_REPOSITORY,
  AsignacionDePlanRepository,
} from '../domain/asignacion-de-plan.repository';
import { AsignacionDePlan } from '../domain/asignacion-de-plan';
import { Prescripcion } from '../domain/prescripcion';
import {
  PlanEditadoNoCreadoError,
  UsuarioNoEncontradoError,
} from '../domain/errores-planes';
import {
  CLIENTES_DE_PLANES,
  ClientesDePlanes,
} from './puertos/clientes-de-planes';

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
//
// Pendiente R4 / E3: comparar con los dias por semana del cliente cuando
// Usuarios tenga ese dato (CU4). PlanEntrenamiento.verificarDiasPorSemana ya
// esta listo.
@Injectable()
export class CrearYAsignarPlan {
  constructor(
    @Inject(PLAN_ENTRENAMIENTO_REPOSITORY)
    private readonly planes: PlanEntrenamientoRepository,
    @Inject(ASIGNACION_DE_PLAN_REPOSITORY)
    private readonly asignaciones: AsignacionDePlanRepository,
    @Inject(CLIENTES_DE_PLANES)
    private readonly clientes: ClientesDePlanes,
  ) {}

  async ejecutar(datos: DatosCrearYAsignarPlan): Promise<PlanCreadoYAsignado> {
    const cliente = await this.clientes.buscar(datos.clienteId);
    if (!cliente) {
      throw new UsuarioNoEncontradoError(datos.clienteId);
    }
    AsignacionDePlan.verificarQuePuedeRecibirPlan(cliente);

    const plan = PlanEntrenamiento.crearPersonalizado(
      this.aDatosDelPlan(datos),
    );

    const planId = await this.planes.agregar(plan);
    if (planId === null) {
      throw new PlanEditadoNoCreadoError();
    }

    const vigente = await this.asignaciones.buscarVigente(cliente.id);
    await this.asignaciones.registrar(
      AsignacionDePlan.reasignar(cliente, vigente, planId, new Date()),
    );

    return { planId, clienteId: cliente.id, plan };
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
