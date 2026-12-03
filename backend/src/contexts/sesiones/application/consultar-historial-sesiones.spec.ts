import { EjerciciosQuery } from '../../ejercicios/contrato';
import { UserRole } from '../../usuarios/contrato';
import {
  HistorialAjenoError,
  RangoFechasInvalidoError,
} from '../domain/errores-sesiones';
import {
  HistorialSesionesQuery,
  SesionHistorialLectura,
} from '../domain/historial-sesiones.query';
import { ConsultarHistorialSesiones } from './consultar-historial-sesiones';

describe('ConsultarHistorialSesiones (caso de uso CU9)', () => {
  const sesionesMock: SesionHistorialLectura[] = [
    {
      id: 2,
      clienteId: 7,
      planId: 10,
      numeroDia: 2,
      fecha: new Date('2026-11-20T18:00:00.000Z'),
      ejercicios: [
        { ejercicioId: 101, series: 4, repeticiones: 8, cargaKg: 50 },
      ],
    },
    {
      id: 1,
      clienteId: 7,
      planId: 10,
      numeroDia: 1,
      fecha: new Date('2026-11-18T18:00:00.000Z'),
      ejercicios: [
        { ejercicioId: 100, series: 4, repeticiones: 8, cargaKg: 62.5 },
      ],
    },
  ];

  function crearUseCase(sesiones: SesionHistorialLectura[] = sesionesMock) {
    const listarPorCliente = jest.fn().mockResolvedValue(sesiones);
    const buscarNombrePorId = jest
      .fn()
      .mockImplementation((id: number) =>
        Promise.resolve(id === 100 ? 'SENTADILLA' : 'PRESS DE BANCA'),
      );
    const historialQuery: HistorialSesionesQuery = { listarPorCliente };
    const ejerciciosQuery: EjerciciosQuery = { buscarNombrePorId };
    const useCase = new ConsultarHistorialSesiones(
      historialQuery,
      ejerciciosQuery,
    );
    return { useCase, listarPorCliente, buscarNombrePorId };
  }

  it('devuelve el historial del propio cliente con nombres de ejercicios resueltos (CA-009.1)', async () => {
    const { useCase, listarPorCliente } = crearUseCase();

    const resultado = await useCase.ejecutar({
      usuarioIdAutenticado: 7,
      rolAutenticado: UserRole.CLIENTE,
      clienteIdSolicitado: 7,
    });

    expect(listarPorCliente).toHaveBeenCalledTimes(1);
    expect(resultado).toHaveLength(2);
    expect(resultado[0].ejercicios[0].nombre).toBe('PRESS DE BANCA');
    expect(resultado[1].ejercicios[0].nombre).toBe('SENTADILLA');
    expect(resultado[1].ejercicios[0].cargaKg).toBe(62.5);
  });

  it('permite al entrenador consultar el historial de cualquier cliente (CA-009.1, CA-009.8)', async () => {
    const { useCase } = crearUseCase();

    const resultado = await useCase.ejecutar({
      usuarioIdAutenticado: 1,
      rolAutenticado: UserRole.ENTRENADOR,
      clienteIdSolicitado: 7,
      desde: '2026-11-01',
      hasta: '2026-11-30',
    });

    expect(resultado).toHaveLength(2);
  });

  it('rechaza si un cliente intenta consultar el historial de otro cliente (CA-009.7)', async () => {
    const { useCase, listarPorCliente } = crearUseCase();

    await expect(
      useCase.ejecutar({
        usuarioIdAutenticado: 7,
        rolAutenticado: UserRole.CLIENTE,
        clienteIdSolicitado: 99,
      }),
    ).rejects.toThrow(HistorialAjenoError);

    expect(listarPorCliente).not.toHaveBeenCalled();
  });

  it('rechaza si la fecha desde es posterior a la fecha hasta sin consultar la BD (CA-009.5)', async () => {
    const { useCase, listarPorCliente } = crearUseCase();

    await expect(
      useCase.ejecutar({
        usuarioIdAutenticado: 7,
        rolAutenticado: UserRole.CLIENTE,
        clienteIdSolicitado: 7,
        desde: '2026-12-10',
        hasta: '2026-12-01',
      }),
    ).rejects.toThrow(RangoFechasInvalidoError);

    expect(listarPorCliente).not.toHaveBeenCalled();
  });

  it('devuelve lista vacia sin consultar ejercicios cuando no hay sesiones en el periodo (CA-009.4)', async () => {
    const { useCase, buscarNombrePorId } = crearUseCase([]);

    const resultado = await useCase.ejecutar({
      usuarioIdAutenticado: 7,
      rolAutenticado: UserRole.CLIENTE,
      clienteIdSolicitado: 7,
    });

    expect(resultado).toEqual([]);
    expect(buscarNombrePorId).not.toHaveBeenCalled();
  });
});
