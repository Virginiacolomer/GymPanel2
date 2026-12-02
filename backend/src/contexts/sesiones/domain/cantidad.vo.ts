import { ValueObject } from '../../../shared/domain/value-object';
import { CantidadInvalidaError } from './errores-sesiones';

// Value Object para series y repeticiones realizadas: entero estrictamente > 0.
export class Cantidad extends ValueObject<{ valor: number }> {
  static crear(valor: number, campo = 'unidades'): Cantidad {
    if (typeof valor !== 'number' || !Number.isInteger(valor) || valor <= 0) {
      throw new CantidadInvalidaError(campo);
    }
    return new Cantidad({ valor });
  }

  get valor(): number {
    return this.props.valor;
  }
}
