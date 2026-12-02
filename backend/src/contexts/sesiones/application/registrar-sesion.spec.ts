import { PlanVigente, PlanesQuery } from '../../planes/contrato';
import {
  CargaInvalidaError,
  ClienteAjenoError,
  ClienteSinPlanVigenteError,
  DiaPlanInvalidoError,
  EjercicioFueraDelDiaError,
} from '../domain/errores-sesiones';
import { SesionEntrenamiento } from '../domain/sesion-entrenamiento';
import { SesionRepository } from '../domain/sesion.repository';
import { RegistrarSesion } from './registrar-sesion';

const planVigenteBase: PlanVigente = {
  planId: 42,
  nombre: 'Fuerza 3 días',
  cantidadDias: 3,
  dias: [
    {
      numeroDia: 1,
      ejercicios: [
        { ejercicioId: 10, series: 4, repeticiones: 8, cargaKg: 60 },
        { ejercicioId: 11, series: 3, repeticiones: 12, cargaKg: 20 },
      ],
    },
    {
      numeroDia: 2,
      ejercicios: [
        { ejercicioId: 20, series: 4, repeticiones: 10, cargaKg: null },
      ],
    },
  ],
};

function crearDependencias(plan: PlanVigente | null = planVigenteBase) {
  let secuenciaId = 100;
  const buscarPlanVigente = jest
    .fn<Promise<PlanVigente | null>, [number]>()
    .mockResolvedValue(plan);
  const guardar = jest
    .fn<Promise<SesionEntrenamiento>, [SesionEntrenamiento]>()
    .mockImplementation((sesion) => {
      secuenciaId += 1;
      return Promise.resolve(
        SesionEntrenamiento.reconstituir({
          id: secuenciaId,
          clienteId: sesion.clienteId,
          planId: sesion.planId,
          numeroDia: sesion.numeroDia,
          fecha: sesion.fecha,
          ejerciciosRealizados: sesion.ejerciciosRealizados,
        }),
      );
    });

  const planes: PlanesQuery = { buscarPlanVigente };
  const sesiones: SesionRepository = { guardar };

  return {
    casoDeUso: new RegistrarSesion(planes, sesiones),
    buscarPlanVigente,
    guardar,
  };
}

describe('RegistrarSesion (CU8)', () => {
  it('registra una sesión válida asociada al plan vigente con fecha del servidor (E2)', async () => {
    const { casoDeUso, buscarPlanVigente, guardar } = crearDependencias();
    const antes = Date.now();

    const guardada = await casoDeUso.ejecutar({
      clienteIdAutenticado: 7,
      numeroDia: 1,
      ejercicios: [
        { ejercicioId: 10, series: 4, repeticiones: 8, cargaKg: 62.5 },
        { ejercicioId: 11, series: 3, repeticiones: 12, cargaKg: 20 },
      ],
    });

    const despues = Date.now();

    expect(buscarPlanVigente).toHaveBeenCalledWith(7);
    expect(guardar).toHaveBeenCalledTimes(1);
    expect(guardada.id).toBe(101);
    expect(guardada.clienteId).toBe(7);
    expect(guardada.planId).toBe(42);
    expect(guardada.numeroDia).toBe(1);
    expect(guardada.fecha.valor.getTime()).toBeGreaterThanOrEqual(antes);
    expect(guardada.fecha.valor.getTime()).toBeLessThanOrEqual(despues);
    expect(guardada.ejerciciosRealizados).toHaveLength(2);
    expect(guardada.ejerciciosRealizados[0].carga?.kg).toBe(62.5);
  });

  it('permite sesión parcial (decisión 2A) y múltiples sesiones del mismo día (decisión 1A)', async () => {
    const { casoDeUso, guardar } = crearDependencias();

    const primera = await casoDeUso.ejecutar({
      clienteIdAutenticado: 7,
      numeroDia: 1,
      ejercicios: [
        { ejercicioId: 10, series: 4, repeticiones: 8, cargaKg: 60 },
      ],
    });
    const segunda = await casoDeUso.ejecutar({
      clienteIdAutenticado: 7,
      numeroDia: 1,
      ejercicios: [
        { ejercicioId: 11, series: 3, repeticiones: 10, cargaKg: 22.5 },
      ],
    });

    expect(guardar).toHaveBeenCalledTimes(2);
    expect(primera.id).toBe(101);
    expect(segunda.id).toBe(102);
  });

  it('permite clienteIdSolicitado igual al cliente autenticado', async () => {
    const { casoDeUso } = crearDependencias();

    const guardada = await casoDeUso.ejecutar({
      clienteIdAutenticado: 7,
      clienteIdSolicitado: 7,
      numeroDia: 2,
      ejercicios: [
        { ejercicioId: 20, series: 3, repeticiones: 10, cargaKg: null },
      ],
    });

    expect(guardada.clienteId).toBe(7);
  });

  it('rechaza si clienteIdSolicitado pertenece a otro cliente (CA-008.4)', async () => {
    const { casoDeUso, buscarPlanVigente, guardar } = crearDependencias();

    await expect(
      casoDeUso.ejecutar({
        clienteIdAutenticado: 7,
        clienteIdSolicitado: 99,
        numeroDia: 1,
        ejercicios: [
          { ejercicioId: 10, series: 4, repeticiones: 8, cargaKg: 60 },
        ],
      }),
    ).rejects.toThrow(ClienteAjenoError);

    expect(buscarPlanVigente).not.toHaveBeenCalled();
    expect(guardar).not.toHaveBeenCalled();
  });

  it('rechaza si el cliente no tiene plan vigente asignado (E13, CA-008.2)', async () => {
    const { casoDeUso, guardar } = crearDependencias(null);

    await expect(
      casoDeUso.ejecutar({
        clienteIdAutenticado: 7,
        numeroDia: 1,
        ejercicios: [
          { ejercicioId: 10, series: 4, repeticiones: 8, cargaKg: 60 },
        ],
      }),
    ).rejects.toThrow(ClienteSinPlanVigenteError);

    expect(guardar).not.toHaveBeenCalled();
  });

  it('no persiste si el día, el ejercicio o la carga violan invariantes del dominio', async () => {
    const { casoDeUso, guardar } = crearDependencias();

    await expect(
      casoDeUso.ejecutar({
        clienteIdAutenticado: 7,
        numeroDia: 9,
        ejercicios: [
          { ejercicioId: 10, series: 4, repeticiones: 8, cargaKg: 60 },
        ],
      }),
    ).rejects.toThrow(DiaPlanInvalidoError);

    await expect(
      casoDeUso.ejecutar({
        clienteIdAutenticado: 7,
        numeroDia: 1,
        ejercicios: [
          { ejercicioId: 20, series: 4, repeticiones: 8, cargaKg: 60 },
        ],
      }),
    ).rejects.toThrow(EjercicioFueraDelDiaError);

    await expect(
      casoDeUso.ejecutar({
        clienteIdAutenticado: 7,
        numeroDia: 1,
        ejercicios: [
          { ejercicioId: 10, series: 4, repeticiones: 8, cargaKg: -5 },
        ],
      }),
    ).rejects.toThrow(CargaInvalidaError);

    expect(guardar).not.toHaveBeenCalled();
  });
});
