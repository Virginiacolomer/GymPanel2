import {
  ProhibidoError,
  ReglaDeNegocioError,
} from '../../../shared/domain/domain-error';

export class PesoCorporalInvalidoError extends ReglaDeNegocioError {
  constructor(motivo: string) {
    super(motivo);
  }
}

export class MedidaCorporalInvalidaError extends ReglaDeNegocioError {
  constructor(motivo: string) {
    super(motivo);
  }
}

export class EvaluacionAjenaError extends ProhibidoError {
  constructor() {
    super(
      'No tenés permiso para acceder a las evaluaciones físicas de otro cliente.',
    );
  }
}
