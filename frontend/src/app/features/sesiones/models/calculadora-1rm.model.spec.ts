import { describe, it, expect } from 'vitest';
import {
  EJERCICIOS_BASICOS_1RM,
  MENSAJE_ADVERTENCIA_PRECISION_EPLEY,
  calcular1RM,
  redondearADiscos,
} from './calculadora-1rm.model';

describe('calculadora-1rm.model (dominio puro HU-010)', () => {
  it('redondea siempre hacia abajo a multiplos de 2.5 kg (CA-010.2)', () => {
    expect(redondearADiscos(96)).toBe(95);
    expect(redondearADiscos(97.49)).toBe(95);
    expect(redondearADiscos(97.5)).toBe(97.5);
    expect(redondearADiscos(58.66)).toBe(57.5);
    expect(redondearADiscos(0)).toBe(0);
    expect(redondearADiscos(-10)).toBe(0);
  });

  it('limita la herramienta a los 4 ejercicios multiarticulares basicos (CA-010.3)', () => {
    const nombres = EJERCICIOS_BASICOS_1RM.map((e) => e.nombre);
    expect(nombres).toEqual([
      'Press de banca plano',
      'Sentadilla trasera',
      'Peso muerto convencional',
      'Press militar con barra',
    ]);
  });

  it('calcula 1RM con Epley y tabla de equivalencias para 80 kg x 6 reps (E19, CA-010.1, CA-010.6)', () => {
    const resultado = calcular1RM(80, 6);

    expect(resultado.valido).toBe(true);
    expect(resultado.rmEstimadoKg).toBe(95);
    expect(resultado.advertenciaPrecision).toBeNull();
    expect(resultado.errorValidacion).toBeNull();
    expect(resultado.equivalencias).toEqual([
      { repeticiones: 1, porcentaje: 100, cargaKg: 95 },
      { repeticiones: 3, porcentaje: 93, cargaKg: 87.5 },
      { repeticiones: 5, porcentaje: 87, cargaKg: 82.5 },
      { repeticiones: 8, porcentaje: 80, cargaKg: 75 },
      { repeticiones: 10, porcentaje: 75, cargaKg: 70 },
      { repeticiones: 12, porcentaje: 70, cargaKg: 65 },
    ]);
  });

  it('toma el 1RM igual a la carga levantada cuando las repeticiones son 1 (CA-010.5)', () => {
    const resultado = calcular1RM(100, 1);

    expect(resultado.valido).toBe(true);
    expect(resultado.rmEstimadoKg).toBe(100);
    expect(resultado.advertenciaPrecision).toBeNull();
    expect(resultado.equivalencias.find((e) => e.repeticiones === 3)?.cargaKg).toBe(92.5);
    expect(resultado.equivalencias.find((e) => e.repeticiones === 5)?.cargaKg).toBe(85);
    expect(resultado.equivalencias.find((e) => e.repeticiones === 10)?.cargaKg).toBe(75);
  });

  it('calcula y emite advertencia de precision cuando las repeticiones superan 10 (CA-010.8)', () => {
    const resultado = calcular1RM(40, 14);

    expect(resultado.valido).toBe(true);
    expect(resultado.rmEstimadoKg).toBe(57.5);
    expect(resultado.advertenciaPrecision).toBe(MENSAJE_ADVERTENCIA_PRECISION_EPLEY);
  });

  it('rechaza cargas no positivas o vacias sin generar equivalencias (CA-010.3)', () => {
    for (const cargaInvalida of [0, -20, null, undefined, Number.NaN]) {
      const resultado = calcular1RM(cargaInvalida, 6);
      expect(resultado.valido).toBe(false);
      expect(resultado.rmEstimadoKg).toBe(0);
      expect(resultado.equivalencias).toEqual([]);
      expect(resultado.errorValidacion).toBeTruthy();
    }
  });

  it('rechaza repeticiones no enteras, negativas o iguales a cero (CA-010.4)', () => {
    for (const repsInvalidas of [0, -3, 5.5, null, undefined, Number.NaN]) {
      const resultado = calcular1RM(80, repsInvalidas);
      expect(resultado.valido).toBe(false);
      expect(resultado.rmEstimadoKg).toBe(0);
      expect(resultado.equivalencias).toEqual([]);
      expect(resultado.errorValidacion).toBeTruthy();
    }
  });
});
