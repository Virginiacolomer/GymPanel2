import { AsignacionDePlan, Reasignacion } from './asignacion-de-plan';

export const ASIGNACION_DE_PLAN_REPOSITORY = Symbol(
  'ASIGNACION_DE_PLAN_REPOSITORY',
);

export interface AsignacionesPorPlan {
  vigentes: number;
  reemplazadas: number;
}

export interface AsignacionDePlanRepository {
  buscarVigente(clienteId: number): Promise<AsignacionDePlan | null>;
  // Guarda el reemplazo del vigente y la asignacion nueva. Se usa dentro de la
  // unidad de trabajo de Planes, que los deja los dos o ninguno (R10).
  registrar(reasignacion: Reasignacion): Promise<void>;
  contarPorPlan(planId: number): Promise<AsignacionesPorPlan>;
}
