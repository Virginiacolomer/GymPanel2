import { MedidaCorporalInvalidaError } from './errores-progreso';

function tieneHastaUnDecimal(valor: number): boolean {
  return Math.abs(valor * 10 - Math.round(valor * 10)) < 1e-9;
}

// Value Object para medidas antropometricas opcionales (cintura en cm, masa magra en kg).
export class MedidaCorporal {
  private constructor(readonly valor: number) {}

  static crearOpcional(
    valor: number | null | undefined,
    nombreCampo: string,
    unidad: string,
  ): MedidaCorporal | null {
    if (valor === null || valor === undefined) {
      return null;
    }

    if (typeof valor !== 'number' || !Number.isFinite(valor) || valor <= 0) {
      throw new MedidaCorporalInvalidaError(
        `El campo ${nombreCampo} debe ser un número mayor a 0 ${unidad}.`,
      );
    }

    if (!tieneHastaUnDecimal(valor)) {
      throw new MedidaCorporalInvalidaError(
        `El campo ${nombreCampo} admite como máximo un decimal.`,
      );
    }

    return new MedidaCorporal(Math.round(valor * 10) / 10);
  }
}
