import { Inject, Injectable } from '@nestjs/common';
import { EvaluacionAjenaError } from '../domain/errores-progreso';
import { EvaluacionFisica } from '../domain/evaluacion-fisica';
import {
  EVALUACION_FISICA_REPOSITORY,
  EvaluacionFisicaRepository,
} from '../domain/evaluacion-fisica.repository';

export interface ConsultarEvolucionFisicaInput {
  clienteIdAutenticado: number;
  clienteIdSolicitado: number;
}

export interface ResumenEvolucionFisica {
  readonly totalRegistros: number;
  readonly pesoActualKg: number | null;
  readonly deltaPesoDesdeInicioKg: number | null;
  readonly deltaPesoUltimoCambioKg: number | null;
  readonly cinturaActualCm: number | null;
  readonly deltaCinturaDesdeInicioCm: number | null;
  readonly masaMagraActualKg: number | null;
  readonly deltaMasaMagraDesdeInicioKg: number | null;
}

export interface EvolucionFisicaResultado {
  readonly evaluaciones: readonly EvaluacionFisica[];
  readonly resumen: ResumenEvolucionFisica;
}

function redondear1Decimal(valor: number): number {
  return Math.round(valor * 10) / 10;
}

function calcularDeltaOpcional(valores: readonly (number | null)[]): {
  actual: number | null;
  deltaDesdeInicio: number | null;
} {
  const validos = valores.filter((v): v is number => v !== null);
  if (validos.length === 0) {
    return { actual: null, deltaDesdeInicio: null };
  }
  const primero = validos[0];
  const ultimo = validos[validos.length - 1];
  return {
    actual: ultimo,
    deltaDesdeInicio:
      validos.length >= 2 ? redondear1Decimal(ultimo - primero) : null,
  };
}

// Caso de uso de lectura CU11 (HU-011): historial cronologico y calculo de
// variaciones acumuladas para ubicar el cambio en <= 30 s (KR 1.3).
@Injectable()
export class ConsultarEvolucionFisica {
  constructor(
    @Inject(EVALUACION_FISICA_REPOSITORY)
    private readonly repo: EvaluacionFisicaRepository,
  ) {}

  async ejecutar(
    input: ConsultarEvolucionFisicaInput,
  ): Promise<EvolucionFisicaResultado> {
    if (input.clienteIdAutenticado !== input.clienteIdSolicitado) {
      throw new EvaluacionAjenaError();
    }

    const evaluaciones = await this.repo.listarPorCliente(
      input.clienteIdSolicitado,
    );

    if (evaluaciones.length === 0) {
      return {
        evaluaciones: [],
        resumen: {
          totalRegistros: 0,
          pesoActualKg: null,
          deltaPesoDesdeInicioKg: null,
          deltaPesoUltimoCambioKg: null,
          cinturaActualCm: null,
          deltaCinturaDesdeInicioCm: null,
          masaMagraActualKg: null,
          deltaMasaMagraDesdeInicioKg: null,
        },
      };
    }

    const primera = evaluaciones[0];
    const ultima = evaluaciones[evaluaciones.length - 1];
    const anterior =
      evaluaciones.length >= 2 ? evaluaciones[evaluaciones.length - 2] : null;

    const cinturaStats = calcularDeltaOpcional(
      evaluaciones.map((e) => e.cintura?.valor ?? null),
    );
    const masaMagraStats = calcularDeltaOpcional(
      evaluaciones.map((e) => e.masaMagra?.valor ?? null),
    );

    return {
      evaluaciones,
      resumen: {
        totalRegistros: evaluaciones.length,
        pesoActualKg: ultima.pesoCorporal.kg,
        deltaPesoDesdeInicioKg:
          evaluaciones.length >= 2
            ? redondear1Decimal(
                ultima.pesoCorporal.kg - primera.pesoCorporal.kg,
              )
            : null,
        deltaPesoUltimoCambioKg: anterior
          ? redondear1Decimal(ultima.pesoCorporal.kg - anterior.pesoCorporal.kg)
          : null,
        cinturaActualCm: cinturaStats.actual,
        deltaCinturaDesdeInicioCm: cinturaStats.deltaDesdeInicio,
        masaMagraActualKg: masaMagraStats.actual,
        deltaMasaMagraDesdeInicioKg: masaMagraStats.deltaDesdeInicio,
      },
    };
  }
}
