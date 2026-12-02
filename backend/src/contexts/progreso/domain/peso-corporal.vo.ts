import { PesoCorporalInvalidoError } from './errores-progreso';

function tieneHastaUnDecimal(valor: number): boolean {
  return Math.abs(valor * 10 - Math.round(valor * 10)) < 1e-9;
}

// Value Object para el peso corporal del cliente (CU11 / HU-011).
// No confundir con Carga (kg movilizados en un ejercicio).
export class PesoCorporal {
  private constructor(readonly kg: number) {}

  static crear(valor: number): PesoCorporal {
    if (typeof valor !== 'number' || !Number.isFinite(valor) || valor <= 0) {
      throw new PesoCorporalInvalidoError(
        'El peso corporal debe ser un número mayor a 0 kg.',
      );
    }

    if (!tieneHastaUnDecimal(valor)) {
      throw new PesoCorporalInvalidoError(
        'El peso corporal admite como máximo un decimal (ej. 76,8 kg).',
      );
    }

    return new PesoCorporal(Math.round(valor * 10) / 10);
  }
}
