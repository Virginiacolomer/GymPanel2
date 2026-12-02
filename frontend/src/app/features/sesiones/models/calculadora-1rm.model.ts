// Modelo de dominio puro para la Calculadora de 1RM (CU10 / HU-010).
// Sin dependencias de Angular ni HTTP (CA-010.10): todas las reglas se prueban en aislamiento.

export const INCREMENTO_DISCOS_KG = 2.5;
export const MAX_REPETICIONES_PRECISION_EPLEY = 10;

export const MENSAJE_ADVERTENCIA_PRECISION_EPLEY =
  'La fórmula de Epley pierde precisión clínica con más de 10 repeticiones.';

export const MENSAJE_AVISO_ORIENTATIVO_1RM =
  'Las sugerencias y cálculos inteligentes son orientativos y de soporte técnico. No reemplazan el criterio profesional ni la supervisión presencial del entrenador.';

export interface EjercicioBasico1RM {
  readonly id: string;
  readonly nombre: string;
}

// Ejercicios multiarticulares basicos habilitados para calculo de 1RM (CA-010.3).
export const EJERCICIOS_BASICOS_1RM: readonly EjercicioBasico1RM[] = [
  { id: 'press-banca-plano', nombre: 'Press de banca plano' },
  { id: 'sentadilla-trasera', nombre: 'Sentadilla trasera' },
  { id: 'peso-muerto-convencional', nombre: 'Peso muerto convencional' },
  { id: 'press-militar-barra', nombre: 'Press militar con barra' },
];

export interface EquivalenciaRM {
  readonly repeticiones: number;
  readonly porcentaje: number;
  readonly cargaKg: number;
}

export interface ResultadoCalculadora1RM {
  readonly valido: boolean;
  readonly rmEstimadoKg: number;
  readonly equivalencias: readonly EquivalenciaRM[];
  readonly advertenciaPrecision: string | null;
  readonly errorValidacion: string | null;
}

// Tabla de porcentajes de repeticiones objetivo (CA-010.6).
export const PORCENTAJES_RM: readonly { readonly repeticiones: number; readonly porcentaje: number }[] = [
  { repeticiones: 1, porcentaje: 100 },
  { repeticiones: 3, porcentaje: 93 },
  { repeticiones: 5, porcentaje: 87 },
  { repeticiones: 8, porcentaje: 80 },
  { repeticiones: 10, porcentaje: 75 },
  { repeticiones: 12, porcentaje: 70 },
];

/**
 * Redondea una carga hacia abajo al multiplo mas cercano de 2,5 kg (CA-010.2),
 * correspondiente a discos reales simetricos (minimo 1,25 kg por lado).
 */
export function redondearADiscos(valorKg: number): number {
  if (!Number.isFinite(valorKg) || valorKg <= 0) {
    return 0;
  }
  return Math.floor(valorKg / INCREMENTO_DISCOS_KG) * INCREMENTO_DISCOS_KG;
}

/**
 * Calcula el 1RM teorico con formula de Epley y proyecta la tabla de cargas equivalentes.
 * Cumple CA-010.1 a CA-010.6 y CA-010.8.
 */
export function calcular1RM(
  cargaKg: number | null | undefined,
  repeticiones: number | null | undefined,
): ResultadoCalculadora1RM {
  if (cargaKg === null || cargaKg === undefined || !Number.isFinite(cargaKg) || cargaKg <= 0) {
    return {
      valido: false,
      rmEstimadoKg: 0,
      equivalencias: [],
      advertenciaPrecision: null,
      errorValidacion: 'La carga debe ser un valor numérico mayor a 0 kg.',
    };
  }

  if (
    repeticiones === null ||
    repeticiones === undefined ||
    !Number.isFinite(repeticiones) ||
    !Number.isInteger(repeticiones) ||
    repeticiones <= 0
  ) {
    return {
      valido: false,
      rmEstimadoKg: 0,
      equivalencias: [],
      advertenciaPrecision: null,
      errorValidacion: 'Las repeticiones deben ser un número entero mayor a 0.',
    };
  }

  // CA-010.5: con exactamente 1 repeticion, el 1RM es igual a la carga levantada.
  // CA-010.1 y CA-010.2: formula de Epley redondeada hacia abajo a multiplos de 2,5 kg.
  const rmEstimadoKg =
    repeticiones === 1 ? cargaKg : redondearADiscos(cargaKg * (1 + repeticiones / 30));

  const equivalencias: EquivalenciaRM[] = PORCENTAJES_RM.map((item) => ({
    repeticiones: item.repeticiones,
    porcentaje: item.porcentaje,
    cargaKg:
      item.repeticiones === 1
        ? rmEstimadoKg
        : redondearADiscos(rmEstimadoKg * (item.porcentaje / 100)),
  }));

  const advertenciaPrecision =
    repeticiones > MAX_REPETICIONES_PRECISION_EPLEY ? MENSAJE_ADVERTENCIA_PRECISION_EPLEY : null;

  return {
    valido: true,
    rmEstimadoKg,
    equivalencias,
    advertenciaPrecision,
    errorValidacion: null,
  };
}
