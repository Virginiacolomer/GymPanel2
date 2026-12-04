import { ValueObject } from '../../../shared/domain/value-object';
import { FechaSesionInvalidaError } from './errores-sesiones';

// Value Object de la fecha de ejecucion de una sesion: asignada por el
// servidor en formato ISO 8601 y nunca futura (Paso 12, CA-008.3).
export class FechaSesion extends ValueObject<{ valor: Date }> {
  static ahora(reloj: () => Date = () => new Date()): FechaSesion {
    return FechaSesion.desdeFecha(reloj(), reloj);
  }

  static desdeFecha(
    fecha: Date,
    reloj: () => Date = () => new Date(),
  ): FechaSesion {
    if (!(fecha instanceof Date) || Number.isNaN(fecha.getTime())) {
      throw new FechaSesionInvalidaError('La fecha de la sesión es inválida.');
    }
    if (fecha.getTime() > reloj().getTime()) {
      throw new FechaSesionInvalidaError(
        'La fecha de la sesión no puede ser futura.',
      );
    }
    return new FechaSesion({ valor: new Date(fecha.getTime()) });
  }

  static reconstituir(fecha: Date): FechaSesion {
    return new FechaSesion({ valor: new Date(fecha.getTime()) });
  }

  get valor(): Date {
    return new Date(this.props.valor.getTime());
  }

  toISOString(): string {
    return this.props.valor.toISOString();
  }
}
