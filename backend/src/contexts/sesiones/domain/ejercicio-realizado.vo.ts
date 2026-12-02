import { ValueObject } from '../../../shared/domain/value-object';
import { Cantidad } from './cantidad.vo';
import { Carga } from './carga.vo';
import { ReglaDeNegocioError } from '../../../shared/domain/domain-error';

export interface EjercicioRealizadoInput {
  ejercicioId: number;
  series: number;
  repeticiones: number;
  cargaKg?: number | null;
}

interface EjercicioRealizadoProps {
  ejercicioId: number;
  series: Cantidad;
  repeticiones: Cantidad;
  carga: Carga | null;
}

// Value Object inmutable que representa lo efectivamente ejecutado en un
// ejercicio dentro de una sesion de entrenamiento.
export class EjercicioRealizado extends ValueObject<EjercicioRealizadoProps> {
  static crear(input: EjercicioRealizadoInput): EjercicioRealizado {
    if (
      typeof input.ejercicioId !== 'number' ||
      !Number.isInteger(input.ejercicioId) ||
      input.ejercicioId <= 0
    ) {
      throw new ReglaDeNegocioError(
        'El identificador del ejercicio debe ser un número entero mayor a 0.',
      );
    }

    return new EjercicioRealizado({
      ejercicioId: input.ejercicioId,
      series: Cantidad.crear(input.series, 'series'),
      repeticiones: Cantidad.crear(input.repeticiones, 'repeticiones'),
      carga: Carga.opcional(input.cargaKg),
    });
  }

  get ejercicioId(): number {
    return this.props.ejercicioId;
  }

  get series(): Cantidad {
    return this.props.series;
  }

  get repeticiones(): Cantidad {
    return this.props.repeticiones;
  }

  get carga(): Carga | null {
    return this.props.carga;
  }
}
