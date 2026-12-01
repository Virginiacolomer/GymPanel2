import { ValueObject } from '../../../shared/domain/value-object';
import {
  EjercicioRepetidoEnPlanError,
  SemanaInvalidaError,
} from './errores-planes';
import { Prescripcion } from './prescripcion';

export type EjerciciosPorDia = Array<number[] | null>;
export type RepeticionesPorDia = Array<string[] | null>;
// Alineado con ejercicios. Una posicion en null es una prescripcion escrita
// como texto libre que no se pudo interpretar (planes del formulario anterior).
export type PrescripcionesPorDia = Array<Array<Prescripcion | null> | null>;

// Ejercicio planificado: ejercicio del catalogo (por id) con su prescripcion.
export interface EjercicioPlanificado {
  ejercicioId: number;
  prescripcion: Prescripcion;
}

// Dia del plan como se lee de un plan guardado.
export interface DiaDelPlan {
  numeroDia: number;
  ejercicios: Array<{ ejercicioId: number; prescripcion: Prescripcion | null }>;
}

// Dia del plan tal como lo arma el entrenador (CU6).
export interface DatosDiaPlan {
  numeroDia: number;
  ejercicios: EjercicioPlanificado[];
}

interface SemanaProps {
  cantidadDias: number;
  ejercicios: EjerciciosPorDia;
  repeticiones: RepeticionesPorDia;
  prescripciones: PrescripcionesPorDia;
}

// La semana de un plan: 7 posiciones fijas, una por dia. Los dias activos
// (1..cantidadDias) tienen ejercicios y repeticiones alineados uno a uno; los
// que exceden cantidadDias van en null.
export class SemanaDeEntrenamiento extends ValueObject<SemanaProps> {
  static readonly DIAS_SEMANA = 7;

  static crear(
    cantidadDias: number,
    ejercicios: EjerciciosPorDia,
    repeticiones: RepeticionesPorDia,
  ): SemanaDeEntrenamiento {
    const ejerciciosValidos = SemanaDeEntrenamiento.normalizarEjercicios(
      cantidadDias,
      ejercicios,
    );
    const repeticionesValidas = SemanaDeEntrenamiento.normalizarRepeticiones(
      cantidadDias,
      repeticiones,
    );
    SemanaDeEntrenamiento.validarAlineacion(
      ejerciciosValidos,
      repeticionesValidas,
    );
    SemanaDeEntrenamiento.validarEjerciciosUnicos(ejerciciosValidos);

    return new SemanaDeEntrenamiento({
      cantidadDias,
      ejercicios: ejerciciosValidos,
      repeticiones: repeticionesValidas,
      prescripciones:
        SemanaDeEntrenamiento.interpretarRepeticiones(repeticionesValidas),
    });
  }

  // Semana armada por dias con prescripciones estructuradas (CU6). Los dias se
  // numeran 1..n sin huecos; la columna repeticiones se completa con el texto
  // de cada prescripcion para las pantallas que todavia la leen.
  static desdeDias(dias: DatosDiaPlan[]): SemanaDeEntrenamiento {
    if (
      !Array.isArray(dias) ||
      dias.length === 0 ||
      dias.length > SemanaDeEntrenamiento.DIAS_SEMANA
    ) {
      throw new SemanaInvalidaError(
        `El plan debe tener entre 1 y ${SemanaDeEntrenamiento.DIAS_SEMANA} dias.`,
      );
    }

    const ordenados = [...dias].sort((a, b) => a.numeroDia - b.numeroDia);
    ordenados.forEach((dia, index) => {
      if (dia.numeroDia !== index + 1) {
        throw new SemanaInvalidaError(
          'Los dias del plan deben numerarse desde 1 y sin saltos ni repetidos.',
        );
      }
    });

    const vacios = SemanaDeEntrenamiento.DIAS_SEMANA - ordenados.length;
    const ejercicios: EjerciciosPorDia = [
      ...ordenados.map((dia) => dia.ejercicios.map((e) => e.ejercicioId)),
      ...Array<null>(vacios).fill(null),
    ];
    const repeticiones: RepeticionesPorDia = [
      ...ordenados.map((dia) =>
        dia.ejercicios.map((e) => e.prescripcion.comoTexto()),
      ),
      ...Array<null>(vacios).fill(null),
    ];
    const prescripciones: PrescripcionesPorDia = [
      ...ordenados.map((dia) => dia.ejercicios.map((e) => e.prescripcion)),
      ...Array<null>(vacios).fill(null),
    ];

    const cantidadDias = ordenados.length;
    const semana = SemanaDeEntrenamiento.crear(
      cantidadDias,
      ejercicios,
      repeticiones,
    );
    return new SemanaDeEntrenamiento({
      cantidadDias,
      ejercicios: semana.ejercicios,
      repeticiones: semana.repeticiones,
      prescripciones,
    });
  }

  // Para datos que ya estan guardados: no se vuelven a validar. Si la fila no
  // tiene prescripciones, se interpretan desde el texto de repeticiones.
  static reconstruir(
    cantidadDias: number,
    ejercicios: EjerciciosPorDia,
    repeticiones: RepeticionesPorDia,
    prescripciones?: PrescripcionesPorDia | null,
  ): SemanaDeEntrenamiento {
    return new SemanaDeEntrenamiento({
      cantidadDias,
      ejercicios,
      repeticiones,
      prescripciones:
        prescripciones ??
        SemanaDeEntrenamiento.interpretarRepeticiones(repeticiones),
    });
  }

  get cantidadDias(): number {
    return this.props.cantidadDias;
  }

  get ejercicios(): EjerciciosPorDia {
    return this.props.ejercicios;
  }

  get repeticiones(): RepeticionesPorDia {
    return this.props.repeticiones;
  }

  get prescripciones(): PrescripcionesPorDia {
    return this.props.prescripciones;
  }

  // Los dias activos (DiaPlan, Paso 7) numerados desde 1, con cada ejercicio
  // planificado y su prescripcion (null si era texto que no se pudo leer).
  dias(): DiaDelPlan[] {
    return this.props.ejercicios.flatMap((idsDelDia, index) =>
      idsDelDia
        ? [
            {
              numeroDia: index + 1,
              ejercicios: idsDelDia.map((ejercicioId, posicion) => ({
                ejercicioId,
                prescripcion:
                  this.props.prescripciones[index]?.[posicion] ?? null,
              })),
            },
          ]
        : [],
    );
  }

  // R6 / E5: un ejercicio aparece una sola vez en todo el plan, no solo dentro
  // de un dia (Sentadilla en el dia 1 y otra vez en el dia 3 se rechaza).
  private static validarEjerciciosUnicos(ejercicios: EjerciciosPorDia): void {
    const vistos = new Set<number>();
    for (const dia of ejercicios) {
      for (const ejercicioId of dia ?? []) {
        if (vistos.has(ejercicioId)) {
          throw new EjercicioRepetidoEnPlanError(ejercicioId);
        }
        vistos.add(ejercicioId);
      }
    }
  }

  private static interpretarRepeticiones(
    repeticiones: RepeticionesPorDia,
  ): PrescripcionesPorDia {
    return (repeticiones ?? []).map((dia) =>
      Array.isArray(dia)
        ? dia.map((texto) => Prescripcion.desdeTexto(texto))
        : null,
    );
  }

  private static normalizarEjercicios(
    cantidadDias: number,
    ejercicios: EjerciciosPorDia,
  ): EjerciciosPorDia {
    if (
      !Array.isArray(ejercicios) ||
      ejercicios.length !== SemanaDeEntrenamiento.DIAS_SEMANA
    ) {
      throw new SemanaInvalidaError(
        'La columna ejercicios debe contener exactamente 7 posiciones.',
      );
    }

    return ejercicios.map((dia, index) => {
      const diaIndex = index + 1;

      if (diaIndex > cantidadDias) {
        if (dia !== null) {
          throw new SemanaInvalidaError(
            `El dia ${diaIndex} debe enviarse como null porque excede la cantidad de dias configurada.`,
          );
        }

        return null;
      }

      if (!Array.isArray(dia) || dia.length === 0) {
        throw new SemanaInvalidaError(
          `El dia ${diaIndex} debe tener un arreglo con al menos un id de ejercicio.`,
        );
      }

      return dia.map((ejercicioId) => {
        if (!Number.isInteger(ejercicioId) || ejercicioId <= 0) {
          throw new SemanaInvalidaError(
            `Todos los ids de ejercicios deben ser enteros mayores a 0. Error en el dia ${diaIndex}.`,
          );
        }

        return ejercicioId;
      });
    });
  }

  private static normalizarRepeticiones(
    cantidadDias: number,
    repeticiones: RepeticionesPorDia,
  ): RepeticionesPorDia {
    if (
      !Array.isArray(repeticiones) ||
      repeticiones.length !== SemanaDeEntrenamiento.DIAS_SEMANA
    ) {
      throw new SemanaInvalidaError(
        'La columna repeticiones debe contener exactamente 7 posiciones.',
      );
    }

    return repeticiones.map((dia, index) => {
      const diaIndex = index + 1;

      if (diaIndex > cantidadDias) {
        if (dia !== null) {
          throw new SemanaInvalidaError(
            `El dia ${diaIndex} de repeticiones debe enviarse como null porque excede la cantidad de dias configurada.`,
          );
        }

        return null;
      }

      if (!Array.isArray(dia) || dia.length === 0) {
        throw new SemanaInvalidaError(
          `El dia ${diaIndex} de repeticiones debe tener al menos un valor.`,
        );
      }

      return dia.map((repeticion, repIndex) => {
        const value = typeof repeticion === 'string' ? repeticion.trim() : '';
        if (!value) {
          throw new SemanaInvalidaError(
            `La repeticion de la posicion ${repIndex + 1} del dia ${diaIndex} es obligatoria.`,
          );
        }

        return value;
      });
    });
  }

  private static validarAlineacion(
    ejercicios: EjerciciosPorDia,
    repeticiones: RepeticionesPorDia,
  ): void {
    for (let index = 0; index < SemanaDeEntrenamiento.DIAS_SEMANA; index += 1) {
      const ejerciciosDia = ejercicios[index];
      const repeticionesDia = repeticiones[index];
      const diaIndex = index + 1;

      if (ejerciciosDia === null || repeticionesDia === null) {
        if (ejerciciosDia !== repeticionesDia) {
          throw new SemanaInvalidaError(
            `El dia ${diaIndex} debe tener ejercicios y repeticiones, o ambos en null.`,
          );
        }

        continue;
      }

      if (ejerciciosDia.length !== repeticionesDia.length) {
        throw new SemanaInvalidaError(
          `El dia ${diaIndex} debe tener la misma cantidad de ejercicios y repeticiones.`,
        );
      }
    }
  }
}
