import { EvaluacionAjenaError } from '../domain/errores-progreso';
import { EvaluacionFisica } from '../domain/evaluacion-fisica';
import { EvaluacionFisicaRepository } from '../domain/evaluacion-fisica.repository';
import { ConsultarEvolucionFisica } from './consultar-evolucion-fisica';
import { RegistrarEvaluacionFisica } from './registrar-evaluacion-fisica';

describe('Casos de uso de Progreso (CU11 / HU-011)', () => {
  function crearRepo(evaluaciones: EvaluacionFisica[] = []) {
    const guardar = jest.fn().mockImplementation((ev: EvaluacionFisica) =>
      Promise.resolve(
        EvaluacionFisica.reconstituir({
          id: 1,
          clienteId: ev.clienteId,
          fecha: ev.fecha,
          pesoCorporalKg: ev.pesoCorporal.kg,
          cinturaCm: ev.cintura?.valor ?? null,
          masaMagraKg: ev.masaMagra?.valor ?? null,
          notas: ev.notas,
        }),
      ),
    );
    const listarPorCliente = jest.fn().mockResolvedValue(evaluaciones);
    const repo: EvaluacionFisicaRepository = { guardar, listarPorCliente };
    return { repo, guardar, listarPorCliente };
  }

  it('registra evaluacion propia y rechaza registrar sobre otro cliente (403)', async () => {
    const { repo, guardar } = crearRepo();
    const useCase = new RegistrarEvaluacionFisica(repo);

    const guardada = await useCase.ejecutar({
      clienteIdAutenticado: 7,
      clienteIdSolicitado: 7,
      pesoCorporalKg: 76.8,
      cinturaCm: 82,
    });

    expect(guardar).toHaveBeenCalledTimes(1);
    expect(guardada.pesoCorporal.kg).toBe(76.8);

    await expect(
      useCase.ejecutar({
        clienteIdAutenticado: 7,
        clienteIdSolicitado: 9,
        pesoCorporalKg: 76.8,
      }),
    ).rejects.toThrow(EvaluacionAjenaError);
  });

  it('calcula variacion acumulada y ultimo cambio sobre 3 mediciones (78.5 -> 77.2 -> 76.8 = -1.7 kg)', async () => {
    const lista = [
      EvaluacionFisica.reconstituir({
        id: 1,
        clienteId: 7,
        fecha: new Date('2026-09-01T10:00:00.000Z'),
        pesoCorporalKg: 78.5,
        cinturaCm: 86,
        masaMagraKg: 61.2,
        notas: null,
      }),
      EvaluacionFisica.reconstituir({
        id: 2,
        clienteId: 7,
        fecha: new Date('2026-10-01T10:00:00.000Z'),
        pesoCorporalKg: 77.2,
        cinturaCm: 84,
        masaMagraKg: 62.0,
        notas: null,
      }),
      EvaluacionFisica.reconstituir({
        id: 3,
        clienteId: 7,
        fecha: new Date('2026-11-01T10:00:00.000Z'),
        pesoCorporalKg: 76.8,
        cinturaCm: 82,
        masaMagraKg: 63.4,
        notas: 'Buen progreso',
      }),
    ];

    const { repo } = crearRepo(lista);
    const useCase = new ConsultarEvolucionFisica(repo);

    const resultado = await useCase.ejecutar({
      clienteIdAutenticado: 7,
      clienteIdSolicitado: 7,
    });

    expect(resultado.evaluaciones).toHaveLength(3);
    expect(resultado.resumen).toEqual({
      totalRegistros: 3,
      pesoActualKg: 76.8,
      deltaPesoDesdeInicioKg: -1.7,
      deltaPesoUltimoCambioKg: -0.4,
      cinturaActualCm: 82,
      deltaCinturaDesdeInicioCm: -4,
      masaMagraActualKg: 63.4,
      deltaMasaMagraDesdeInicioKg: 2.2,
    });
  });

  it('devuelve resumen vacio cuando el cliente aun no cargo mediciones y bloquea acceso ajeno', async () => {
    const { repo, listarPorCliente } = crearRepo([]);
    const useCase = new ConsultarEvolucionFisica(repo);

    const vacio = await useCase.ejecutar({
      clienteIdAutenticado: 7,
      clienteIdSolicitado: 7,
    });
    expect(vacio.evaluaciones).toEqual([]);
    expect(vacio.resumen.totalRegistros).toBe(0);
    expect(vacio.resumen.pesoActualKg).toBeNull();

    listarPorCliente.mockClear();
    await expect(
      useCase.ejecutar({
        clienteIdAutenticado: 7,
        clienteIdSolicitado: 8,
      }),
    ).rejects.toThrow(EvaluacionAjenaError);
    expect(listarPorCliente).not.toHaveBeenCalled();
  });
});
