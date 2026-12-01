import {
  EjercicioCatalogoItem,
  EjercicioRepository,
} from '../domain/ejercicio.repository';
import { ListarCatalogoEjercicios } from './listar-catalogo-ejercicios';

describe('ListarCatalogoEjercicios (CU1)', () => {
  function crearMockRepo(items: EjercicioCatalogoItem[]) {
    const buscarCatalogo = jest
      .fn<Promise<EjercicioCatalogoItem[]>, [string?]>()
      .mockResolvedValue(items);
    const guardar = jest.fn();
    const eliminar = jest.fn();

    const repo: EjercicioRepository = {
      guardar,
      buscarPorId: jest.fn(),
      buscarTodos: jest.fn(),
      buscarCatalogo,
      buscarPorGrupoMuscularId: jest.fn(),
      eliminar,
    };

    return { repo, buscarCatalogo, guardar, eliminar };
  }

  it('CA-001.1: devuelve el catalogo con id, nombre, descripcion, imagen y grupo_muscular_id', async () => {
    const { repo, buscarCatalogo, guardar, eliminar } = crearMockRepo([
      {
        id: 1,
        nombre: 'PRESS DE BANCA',
        descripcion: 'Empuje horizontal',
        imagen: 'https://ejemplo.test/press.png',
        grupoMuscularId: 10,
      },
      {
        id: 2,
        nombre: 'SENTADILLA',
        descripcion: null,
        imagen: null,
        grupoMuscularId: 11,
      },
    ]);

    const casoDeUso = new ListarCatalogoEjercicios(repo);
    const resultado = await casoDeUso.ejecutar();

    expect(buscarCatalogo).toHaveBeenCalledWith(undefined);
    expect(resultado).toEqual([
      {
        id: 1,
        nombre: 'PRESS DE BANCA',
        descripcion: 'Empuje horizontal',
        imagen: 'https://ejemplo.test/press.png',
        grupo_muscular_id: 10,
      },
      {
        id: 2,
        nombre: 'SENTADILLA',
        descripcion: null,
        imagen: null,
        grupo_muscular_id: 11,
      },
    ]);
    // Solo lectura: no modifica estado
    expect(guardar).not.toHaveBeenCalled();
    expect(eliminar).not.toHaveBeenCalled();
  });

  it('CA-001.2: delega el filtro por nombre al repositorio', async () => {
    const { repo, buscarCatalogo } = crearMockRepo([
      {
        id: 1,
        nombre: 'PRESS DE BANCA',
        descripcion: null,
        imagen: null,
        grupoMuscularId: 10,
      },
    ]);

    const casoDeUso = new ListarCatalogoEjercicios(repo);
    const resultado = await casoDeUso.ejecutar('press');

    expect(buscarCatalogo).toHaveBeenCalledWith('press');
    expect(resultado).toHaveLength(1);
    expect(resultado[0].nombre).toBe('PRESS DE BANCA');
  });

  it('CA-001.3: devuelve lista vacia cuando no hay coincidencias', async () => {
    const { repo } = crearMockRepo([]);
    const casoDeUso = new ListarCatalogoEjercicios(repo);

    const resultado = await casoDeUso.ejecutar('inexistente');

    expect(resultado).toEqual([]);
  });
});
