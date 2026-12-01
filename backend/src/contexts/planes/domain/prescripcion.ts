import { ValueObject } from '../../../shared/domain/value-object';
import { PrescripcionInvalidaError } from './errores-planes';

interface PrescripcionProps {
  series: number;
  repeticiones: number;
  // Carga sugerida en kg; null cuando el entrenador no la indica.
  cargaKg: number | null;
}

// Pauta objetivo de un ejercicio planificado: series x repeticiones x carga
// (opcional, en kg). Lenguaje ubicuo, Paso 3; VOs Cantidad y Peso del Paso 7.
// No confundir con la Carga de un ejercicio realizado en una sesion.
export class Prescripcion extends ValueObject<PrescripcionProps> {
  // "4x8", "4 x 8", "4x8 60 kg", "3x6 - 62,5 kg". Lo que no respete esta forma
  // no se interpreta (ver desdeTexto).
  private static readonly FORMATO_TEXTO =
    /^\s*(\d+)\s*[xX×]\s*(\d+)\s*(?:-?\s*(\d+(?:[.,]\d+)?)\s*kg)?\s*$/;

  static crear(
    series: number,
    repeticiones: number,
    cargaKg: number | null = null,
  ): Prescripcion {
    if (!Number.isInteger(series) || series <= 0) {
      throw new PrescripcionInvalidaError(
        'Las series deben ser un numero entero mayor a 0.',
      );
    }
    if (!Number.isInteger(repeticiones) || repeticiones <= 0) {
      throw new PrescripcionInvalidaError(
        'Las repeticiones deben ser un numero entero mayor a 0.',
      );
    }
    if (cargaKg !== null && (!Number.isFinite(cargaKg) || cargaKg < 0)) {
      throw new PrescripcionInvalidaError(
        'La carga debe ser un numero mayor o igual a 0 kg.',
      );
    }
    return new Prescripcion({ series, repeticiones, cargaKg });
  }

  // Interpreta el texto libre que guardan los planes armados con el formulario
  // anterior. Devuelve null si el texto no tiene la forma "series x reps".
  static desdeTexto(texto: string): Prescripcion | null {
    const coincidencia = Prescripcion.FORMATO_TEXTO.exec(texto);
    if (!coincidencia) {
      return null;
    }
    const [, series, repeticiones, carga] = coincidencia;
    try {
      return Prescripcion.crear(
        Number(series),
        Number(repeticiones),
        carga === undefined ? null : Number(carga.replace(',', '.')),
      );
    } catch {
      return null;
    }
  }

  get series(): number {
    return this.props.series;
  }

  get repeticiones(): number {
    return this.props.repeticiones;
  }

  get cargaKg(): number | null {
    return this.props.cargaKg;
  }

  // Texto que se guarda en la columna repeticiones para que las pantallas que
  // todavia la leen sigan mostrando la prescripcion (ej. "4x8 60 kg").
  comoTexto(): string {
    const base = `${this.series}x${this.repeticiones}`;
    return this.cargaKg === null ? base : `${base} ${this.cargaKg} kg`;
  }
}
