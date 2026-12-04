import { MedidaCorporal } from './medida-corporal.vo';
import { PesoCorporal } from './peso-corporal.vo';

export interface CrearEvaluacionFisicaInput {
  clienteId: number;
  pesoCorporalKg: number;
  cinturaCm?: number | null;
  masaMagraKg?: number | null;
  notas?: string | null;
  fecha?: Date;
}

export interface ReconstituirEvaluacionFisicaInput {
  id: number;
  clienteId: number;
  fecha: Date;
  pesoCorporalKg: number;
  cinturaCm: number | null;
  masaMagraKg: number | null;
  notas: string | null;
}

function normalizarNotas(notas?: string | null): string | null {
  if (notas === null || notas === undefined) {
    return null;
  }
  const limpio = notas.trim();
  return limpio === '' ? null : limpio;
}

// Raiz de agregado del bounded context Progreso (CU11 / HU-011).
// Registro opcional y privado de composicion corporal con fecha del servidor.
export class EvaluacionFisica {
  private constructor(
    readonly id: number | null,
    readonly clienteId: number,
    readonly fecha: Date,
    readonly pesoCorporal: PesoCorporal,
    readonly cintura: MedidaCorporal | null,
    readonly masaMagra: MedidaCorporal | null,
    readonly notas: string | null,
  ) {}

  static crear(input: CrearEvaluacionFisicaInput): EvaluacionFisica {
    const pesoCorporal = PesoCorporal.crear(input.pesoCorporalKg);
    const cintura = MedidaCorporal.crearOpcional(
      input.cinturaCm,
      'cintura',
      'cm',
    );
    const masaMagra = MedidaCorporal.crearOpcional(
      input.masaMagraKg,
      'masa magra',
      'kg',
    );

    return new EvaluacionFisica(
      null,
      input.clienteId,
      input.fecha ?? new Date(),
      pesoCorporal,
      cintura,
      masaMagra,
      normalizarNotas(input.notas),
    );
  }

  static reconstituir(
    input: ReconstituirEvaluacionFisicaInput,
  ): EvaluacionFisica {
    return new EvaluacionFisica(
      input.id,
      input.clienteId,
      input.fecha,
      PesoCorporal.crear(input.pesoCorporalKg),
      MedidaCorporal.crearOpcional(input.cinturaCm, 'cintura', 'cm'),
      MedidaCorporal.crearOpcional(input.masaMagraKg, 'masa magra', 'kg'),
      normalizarNotas(input.notas),
    );
  }
}
