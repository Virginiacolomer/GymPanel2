// Puerto que Planes expone a otros contextos (AGENTS.md seccion 13). Primer
// consumidor: Sesiones (CU8) para validar plan vigente y dia del plan (E13).
// Sin NestJS ni TypeORM: se importa desde contexts/planes/contrato.ts.
export const PLANES_QUERY = Symbol('PLANES_QUERY');

export interface EjercicioPlanificadoVigente {
  ejercicioId: number;
  // null solo en planes viejos cuyo texto de repeticiones no se pudo leer.
  series: number | null;
  repeticiones: number | null;
  // Opcional: la indica el entrenador.
  cargaKg: number | null;
}

export interface DiaDelPlanVigente {
  // 1..cantidadDias
  numeroDia: number;
  ejercicios: EjercicioPlanificadoVigente[];
}

export interface PlanVigente {
  planId: number;
  nombre: string;
  cantidadDias: number;
  dias: DiaDelPlanVigente[];
}

export interface PlanesQuery {
  // null si el cliente no tiene plan VIGENTE (E13). No valida el estado del
  // cliente: eso es de Usuarios (UsuariosQuery.buscarEstadoPorId, R8).
  buscarPlanVigente(clienteId: number): Promise<PlanVigente | null>;
}

// Puerto segregado (SOLID-I): Ejercicios (CU2, CA-002.5) solo consulta si un
// ejercicio esta referenciado en planes, sin acoplar a otros consumidores de PlanesQuery.
export const USO_EJERCICIO_EN_PLANES_QUERY = Symbol(
  'USO_EJERCICIO_EN_PLANES_QUERY',
);

export interface UsoEjercicioEnPlanesQuery {
  // true si el ejercicio aparece en al menos un plan (CA-002.5, HU-002).
  estaEjercicioEnUso(ejercicioId: number): Promise<boolean>;
}
