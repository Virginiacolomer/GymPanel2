import type { PlanVigente } from '../../planes/contrato';
import {
  CantidadInvalidaError,
  CargaInvalidaError,
  DiaPlanInvalidoError,
  EjercicioDuplicadoEnSesionError,
  EjercicioFueraDelDiaError,
  SesionSinEjerciciosError,
} from './errores-sesiones';
import { FechaSesion } from './fecha-sesion.vo';
import { SesionEntrenamiento } from './sesion-entrenamiento';

const PLAN_FUERZA_3_DIAS: PlanVigente = {
  planId: 10,
  nombre: 'Fuerza 3 dias',
  cantidadDias: 3,
  dias: [
    {
      numeroDia: 1,
      ejercicios: [
        { ejercicioId: 101, series: 4, repeticiones: 8, cargaKg: 60 },
        { ejercicioId: 102, series: 3, repeticiones: 10, cargaKg: null },
      ],
    },
    {
      numeroDia: 2,
      ejercicios: [
        { ejercicioId: 103, series: 4, repeticiones: 8, cargaKg: 50 },
      ],
    },
  ],
};

describe('SesionEntrenamiento (agregado raiz)', () => {
  const fecha = FechaSesion.ahora(() => new Date('2026-12-01T18:00:00.000Z'));

  it('crea una sesion valida con carga real y permite sesion parcial (E2, 2A)', () => {
    const sesion = SesionEntrenamiento.crear({
      clienteId: 7,
      planVigente: PLAN_FUERZA_3_DIAS,
      numeroDia: 1,
      fecha,
      ejercicios: [
        { ejercicioId: 101, series: 4, repeticiones: 8, cargaKg: 62.5 },
      ],
    });

    expect(sesion.clienteId).toBe(7);
    expect(sesion.planId).toBe(10);
    expect(sesion.numeroDia).toBe(1);
    expect(sesion.fecha.toISOString()).toBe('2026-12-01T18:00:00.000Z');
    expect(sesion.ejerciciosRealizados).toHaveLength(1);
    expect(sesion.ejerciciosRealizados[0].carga?.kg).toBe(62.5);
  });

  it('admite ejercicios sin carga externa (carga null)', () => {
    const sesion = SesionEntrenamiento.crear({
      clienteId: 7,
      planVigente: PLAN_FUERZA_3_DIAS,
      numeroDia: 1,
      fecha,
      ejercicios: [
        { ejercicioId: 102, series: 3, repeticiones: 12, cargaKg: null },
      ],
    });

    expect(sesion.ejerciciosRealizados[0].carga).toBeNull();
  });

  it('mantiene la coleccion de ejercicios inmutable (R7)', () => {
    const sesion = SesionEntrenamiento.crear({
      clienteId: 7,
      planVigente: PLAN_FUERZA_3_DIAS,
      numeroDia: 1,
      fecha,
      ejercicios: [
        { ejercicioId: 101, series: 4, repeticiones: 8, cargaKg: 62.5 },
      ],
    });

    expect(Object.isFrozen(sesion.ejerciciosRealizados)).toBe(true);
  });

  it('rechaza si el dia no pertenece al plan vigente', () => {
    expect(() =>
      SesionEntrenamiento.crear({
        clienteId: 7,
        planVigente: PLAN_FUERZA_3_DIAS,
        numeroDia: 5,
        fecha,
        ejercicios: [
          { ejercicioId: 101, series: 4, repeticiones: 8, cargaKg: 60 },
        ],
      }),
    ).toThrow(DiaPlanInvalidoError);
  });

  it('rechaza una sesion sin ejercicios realizados', () => {
    expect(() =>
      SesionEntrenamiento.crear({
        clienteId: 7,
        planVigente: PLAN_FUERZA_3_DIAS,
        numeroDia: 1,
        fecha,
        ejercicios: [],
      }),
    ).toThrow(SesionSinEjerciciosError);
  });

  it('rechaza un ejercicio que no pertenece al dia elegido del plan', () => {
    expect(() =>
      SesionEntrenamiento.crear({
        clienteId: 7,
        planVigente: PLAN_FUERZA_3_DIAS,
        numeroDia: 1,
        fecha,
        ejercicios: [
          { ejercicioId: 103, series: 4, repeticiones: 8, cargaKg: 50 },
        ],
      }),
    ).toThrow(EjercicioFueraDelDiaError);
  });

  it('rechaza ejercicios repetidos dentro de la misma sesion', () => {
    expect(() =>
      SesionEntrenamiento.crear({
        clienteId: 7,
        planVigente: PLAN_FUERZA_3_DIAS,
        numeroDia: 1,
        fecha,
        ejercicios: [
          { ejercicioId: 101, series: 4, repeticiones: 8, cargaKg: 60 },
          { ejercicioId: 101, series: 3, repeticiones: 10, cargaKg: 55 },
        ],
      }),
    ).toThrow(EjercicioDuplicadoEnSesionError);
  });

  it('rechaza series o repeticiones menores o iguales a 0', () => {
    expect(() =>
      SesionEntrenamiento.crear({
        clienteId: 7,
        planVigente: PLAN_FUERZA_3_DIAS,
        numeroDia: 1,
        fecha,
        ejercicios: [
          { ejercicioId: 101, series: 4, repeticiones: 0, cargaKg: 60 },
        ],
      }),
    ).toThrow(CantidadInvalidaError);
  });

  it('rechaza una carga negativa', () => {
    expect(() =>
      SesionEntrenamiento.crear({
        clienteId: 7,
        planVigente: PLAN_FUERZA_3_DIAS,
        numeroDia: 1,
        fecha,
        ejercicios: [
          { ejercicioId: 101, series: 4, repeticiones: 8, cargaKg: -5 },
        ],
      }),
    ).toThrow(CargaInvalidaError);
  });
});
