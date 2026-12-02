import {
  AlmacenamientoImagenes,
  ArchivoImagen,
} from '../domain/almacenamiento-imagenes';
import { Ejercicio } from '../domain/ejercicio';
import { EjercicioRepository } from '../domain/ejercicio.repository';
import {
  EjercicioYaExisteAlCrearError,
  FormatoImagenEjercicioInvalidoError,
  ImagenEjercicioObligatoriaError,
  NombreEjercicioVacioError,
} from '../domain/errores-ejercicios';
import { GrupoMuscular } from '../domain/grupo-muscular';
import { GrupoMuscularRepository } from '../domain/grupo-muscular.repository';
import { NombreEjercicio } from '../domain/nombre-ejercicio.vo';
import { NombreGrupoMuscular } from '../domain/nombre-grupo-muscular.vo';
import { RegistrarEjercicioConImagen } from './registrar-ejercicio-con-imagen';

describe('RegistrarEjercicioConImagen (CU2)', () => {
  const imagenValida: ArchivoImagen = {
    mimetype: 'image/jpeg',
    buffer: Buffer.from('jpg-valido'),
  };

  function crearDobles(ejerciciosExistentes: Ejercicio[] = []) {
    let siguienteId = 10;
    const guardar = jest.fn<Promise<Ejercicio>, [Ejercicio]>((ej) =>
      Promise.resolve(
        Ejercicio.crear({
          id: ej.id > 0 ? ej.id : siguienteId++,
          nombre: ej.nombre,
          descripcion: ej.descripcion,
          grupoMuscularId: ej.grupoMuscularId,
          imagenUrl: ej.imagenUrl,
        }),
      ),
    );
    const buscarTodos = jest
      .fn<Promise<Ejercicio[]>, []>()
      .mockResolvedValue(ejerciciosExistentes);
    const eliminar = jest.fn<Promise<void>, [number]>().mockResolvedValue();

    const ejercicioRepo: EjercicioRepository = {
      guardar,
      buscarPorId: jest.fn(),
      buscarTodos,
      buscarCatalogo: jest.fn(),
      buscarPorGrupoMuscularId: jest.fn(),
      eliminar,
    };

    const grupoRepo: GrupoMuscularRepository = {
      guardar: jest.fn(),
      buscarPorId: jest.fn().mockResolvedValue(
        GrupoMuscular.crear({
          id: 3,
          nombre: NombreGrupoMuscular.crear('espalda'),
        }),
      ),
      buscarPorIdConEjercicios: jest.fn(),
      buscarTodosConEjercicios: jest.fn(),
      buscarTodosResumen: jest.fn(),
      buscarTodos: jest.fn(),
    };

    // Doble en memoria de AlmacenamientoImagenes (cierra deuda tecnica DT-03).
    const subirImagen = jest
      .fn<Promise<string>, [number, ArchivoImagen]>()
      .mockImplementation((id) =>
        Promise.resolve(`https://storage.test/ejercicios/${id}.jpg`),
      );
    const eliminarImagen = jest
      .fn<Promise<void>, [string]>()
      .mockResolvedValue();

    const storage: AlmacenamientoImagenes = {
      subirImagen,
      eliminarImagen,
    };

    const casoDeUso = new RegistrarEjercicioConImagen(
      ejercicioRepo,
      grupoRepo,
      storage,
    );

    return { casoDeUso, guardar, eliminar, subirImagen };
  }

  it('CA-002.1: sube la imagen al almacenamiento, guarda la URL y devuelve el ejercicio registrado', async () => {
    const { casoDeUso, guardar, subirImagen } = crearDobles();

    const resultado = await casoDeUso.ejecutar({
      nombre: '  Remo con barra  ',
      descripcion: '  Traccion horizontal de espalda  ',
      grupoMuscularId: 3,
      imagen: imagenValida,
    });

    expect(subirImagen).toHaveBeenCalledWith(10, imagenValida);
    expect(guardar).toHaveBeenCalledTimes(2);
    expect(resultado).toEqual({
      id: 10,
      nombre: 'REMO CON BARRA',
      descripcion: 'Traccion horizontal de espalda',
      imagen: 'https://storage.test/ejercicios/10.jpg',
      grupo_muscular_id: 3,
      message: 'Ejercicio registrado correctamente.',
    });
  });

  it('CA-002.2 (E14): rechaza sin imagen sin tocar repositorio ni storage', async () => {
    const { casoDeUso, guardar, subirImagen } = crearDobles();

    await expect(
      casoDeUso.ejecutar({
        nombre: 'Remo con barra',
        grupoMuscularId: 3,
      }),
    ).rejects.toThrow(ImagenEjercicioObligatoriaError);

    expect(guardar).not.toHaveBeenCalled();
    expect(subirImagen).not.toHaveBeenCalled();
  });

  it('CA-002.3: rechaza archivo con formato invalido antes de persistir', async () => {
    const { casoDeUso, guardar, subirImagen } = crearDobles();

    await expect(
      casoDeUso.ejecutar({
        nombre: 'Zancadas',
        grupoMuscularId: 3,
        imagen: { mimetype: 'application/pdf', buffer: Buffer.from('pdf') },
      }),
    ).rejects.toThrow(FormatoImagenEjercicioInvalidoError);

    expect(guardar).not.toHaveBeenCalled();
    expect(subirImagen).not.toHaveBeenCalled();
  });

  it('CA-002.4: rechaza nombre vacio o duplicado sin guardar ni subir imagen', async () => {
    const existente = Ejercicio.crear({
      id: 1,
      nombre: NombreEjercicio.crear('Sentadilla'),
      grupoMuscularId: 3,
    });
    const { casoDeUso, guardar, subirImagen } = crearDobles([existente]);

    await expect(
      casoDeUso.ejecutar({
        nombre: '   ',
        grupoMuscularId: 3,
        imagen: imagenValida,
      }),
    ).rejects.toThrow(NombreEjercicioVacioError);

    await expect(
      casoDeUso.ejecutar({
        nombre: '  sentadilla  ',
        grupoMuscularId: 3,
        imagen: imagenValida,
      }),
    ).rejects.toThrow(EjercicioYaExisteAlCrearError);

    expect(guardar).not.toHaveBeenCalled();
    expect(subirImagen).not.toHaveBeenCalled();
  });

  it('compensa eliminando el ejercicio si falla la subida a almacenamiento', async () => {
    const { casoDeUso, eliminar, subirImagen } = crearDobles();
    subirImagen.mockRejectedValueOnce(new Error('Error de red en Storage'));

    await expect(
      casoDeUso.ejecutar({
        nombre: 'Dominadas',
        grupoMuscularId: 3,
        imagen: imagenValida,
      }),
    ).rejects.toThrow('Error de red en Storage');

    expect(eliminar).toHaveBeenCalledWith(10);
  });
});
