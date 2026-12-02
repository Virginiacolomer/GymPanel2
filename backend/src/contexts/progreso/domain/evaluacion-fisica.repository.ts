import { EvaluacionFisica } from './evaluacion-fisica';

export const EVALUACION_FISICA_REPOSITORY = Symbol(
  'EVALUACION_FISICA_REPOSITORY',
);

// Puerto de persistencia de evaluaciones fisicas: guarda y lista en orden cronologico.
export interface EvaluacionFisicaRepository {
  guardar(evaluacion: EvaluacionFisica): Promise<EvaluacionFisica>;
  listarPorCliente(clienteId: number): Promise<EvaluacionFisica[]>;
}
