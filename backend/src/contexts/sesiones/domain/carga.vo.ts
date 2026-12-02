import { ValueObject } from '../../../shared/domain/value-object';
import { CargaInvalidaError } from './errores-sesiones';

// Value Object para la carga movilizada en un ejercicio (en kg, >= 0).
// Lenguaje ubicuo: se llama Carga para no confundir con Peso corporal (CU11).
export class Carga extends ValueObject<{ kg: number }> {
  static crear(kg: number): Carga {
    if (typeof kg !== 'number' || !Number.isFinite(kg) || kg < 0) {
      throw new CargaInvalidaError();
    }
    return new Carga({ kg: Math.round(kg * 100) / 100 });
  }

  static opcional(kg: number | null | undefined): Carga | null {
    if (kg === null || kg === undefined) {
      return null;
    }
    return Carga.crear(kg);
  }

  get kg(): number {
    return this.props.kg;
  }
}
