// Puerto que Ejercicios expone a otros contextos (AGENTS.md seccion 13). Primer
// consumidor: Planes (CU6), para nombrar el ejercicio repetido en el mensaje
// de R6 / E5. Sin NestJS ni TypeORM: se importa desde contexts/ejercicios/contrato.ts.
export const EJERCICIOS_QUERY = Symbol('EJERCICIOS_QUERY');

export interface EjerciciosQuery {
  // null si el ejercicio no existe.
  buscarNombrePorId(id: number): Promise<string | null>;
}
