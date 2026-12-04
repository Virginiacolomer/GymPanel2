import { PlanEntrenamientoRepository } from '../../domain/plan-entrenamiento.repository';
import { AsignacionDePlanRepository } from '../../domain/asignacion-de-plan.repository';

// Unit of Work de Planes (AGENTS.md 4.7): guardar un plan y cambiar la
// asignacion de un cliente es una sola operacion. Si algo falla no queda nada
// guardado (CA-006.3: "sin persistir cambios"). Ademas los cambios de un
// mismo cliente se hacen de a uno, asi dos asignaciones simultaneas no leen el
// mismo plan vigente (R10). No valida ni crea: solo guarda (AGENTS.md 4.7).
export const UNIDAD_DE_TRABAJO_PLANES = Symbol('UNIDAD_DE_TRABAJO_PLANES');

export interface RepositoriosDePlanes {
  planes: PlanEntrenamientoRepository;
  asignaciones: AsignacionDePlanRepository;
}

export interface UnidadDeTrabajoPlanes {
  paraCliente<T>(
    clienteId: number,
    trabajo: (repositorios: RepositoriosDePlanes) => Promise<T>,
  ): Promise<T>;
}
