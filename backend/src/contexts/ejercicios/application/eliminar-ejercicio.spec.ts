import { UsoEjercicioEnPlanesQuery } from '../../planes/contrato';
import { Ejercicio } from '../domain/ejercicio';
import { EjercicioRepository } from '../domain/ejercicio.repository';
import {
  EjercicioEnUsoError,
  EjercicioNoEncontradoError,
} from '../domain/errores-ejercicios';
import { NombreEjercicio } from '../domain/nombre-ejercicio.vo';
import { EliminarEjercicio } from './eliminar-ejercicio';

describe('EliminarEjercicio (CU2 - CA-002.5)', () => {
  const sentadilla = Ejercicio.crear({
    id: 7,
    nombre: NombreEjercicio.crear('Sentadilla'),
    grupoMuscularId: 1,
  });

  function crearDobles(existe: boolean, enUso: boolean) {
    const eliminar = jest.fn<Promise<void>, [number]>().mockResolvedValue();
    const ejercicioRepo: EjercicioRepository = {
      guardar: jest.fn(),
      buscarPorId: jest.fn().mockResolvedValue(existe ? sentadilla : null),
      buscarTodos: jest.fn(),
      buscarCatalogo: jest.fn(),
      buscarPorGrupoMuscularId: jest.fn(),
      eliminar,
    };

    const estaEjercicioEnUso = jest
      .fn<Promise<boolean>, [number]>()
      .mockResolvedValue(enUso);
    const usoEjercicioEnPlanes: UsoEjercicioEnPlanesQuery = {
      estaEjercicioEnUso,
    };

    return {
      casoDeUso: new EliminarEjercicio(ejercicioRepo, usoEjercicioEnPlanes),
      eliminar,
      estaEjercicioEnUso,
    };
  }

  it('CA-002.5: rechaza con EjercicioEnUsoError si el ejercicio esta en un plan', async () => {
    const { casoDeUso, eliminar, estaEjercicioEnUso } = crearDobles(true, true);

    await expect(casoDeUso.ejecutar(7)).rejects.toThrow(EjercicioEnUsoError);
    expect(estaEjercicioEnUso).toHaveBeenCalledWith(7);
    expect(eliminar).not.toHaveBeenCalled();
  });

  it('elimina el ejercicio cuando no esta en uso en ningun plan', async () => {
    const { casoDeUso, eliminar } = crearDobles(true, false);

    const resultado = await casoDeUso.ejecutar(7);

    expect(eliminar).toHaveBeenCalledWith(7);
    expect(resultado).toEqual({
      id: 7,
      message: 'Ejercicio eliminado correctamente.',
    });
  });

  it('lanza EjercicioNoEncontradoError si el ejercicio no existe', async () => {
    const { casoDeUso, eliminar, estaEjercicioEnUso } = crearDobles(
      false,
      false,
    );

    await expect(casoDeUso.ejecutar(999)).rejects.toThrow(
      EjercicioNoEncontradoError,
    );
    expect(estaEjercicioEnUso).not.toHaveBeenCalled();
    expect(eliminar).not.toHaveBeenCalled();
  });
});
