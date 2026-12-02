import { Inject, Injectable } from '@nestjs/common';
import {
  ALMACENAMIENTO_IMAGENES,
  AlmacenamientoImagenes,
  ArchivoImagen,
} from '../domain/almacenamiento-imagenes';
import { Ejercicio } from '../domain/ejercicio';
import {
  EJERCICIO_REPOSITORY,
  EjercicioRepository,
} from '../domain/ejercicio.repository';
import {
  EjercicioYaExisteAlCrearError,
  GrupoMuscularIdInvalidoError,
  GrupoMuscularNoEncontradoError,
} from '../domain/errores-ejercicios';
import {
  GRUPO_MUSCULAR_REPOSITORY,
  GrupoMuscularRepository,
} from '../domain/grupo-muscular.repository';
import { ImagenEjercicio } from '../domain/imagen-ejercicio.vo';
import { NombreEjercicio } from '../domain/nombre-ejercicio.vo';

export interface RegistrarEjercicioConImagenInput {
  nombre: string;
  descripcion?: string | null;
  grupoMuscularId: number;
  imagen?: ArchivoImagen;
}

export interface EjercicioRegistradoRespuesta {
  id: number;
  nombre: string;
  descripcion: string | null;
  imagen: string;
  grupo_muscular_id: number;
  message: string;
}

// CU2 Registrar ejercicio con imagen obligatoria (CA-002.1 a CA-002.4, E14).
@Injectable()
export class RegistrarEjercicioConImagen {
  constructor(
    @Inject(EJERCICIO_REPOSITORY)
    private readonly ejercicioRepository: EjercicioRepository,
    @Inject(GRUPO_MUSCULAR_REPOSITORY)
    private readonly grupoMuscularRepository: GrupoMuscularRepository,
    @Inject(ALMACENAMIENTO_IMAGENES)
    private readonly storage: AlmacenamientoImagenes,
  ) {}

  async ejecutar(
    input: RegistrarEjercicioConImagenInput,
  ): Promise<EjercicioRegistradoRespuesta> {
    // Primero se validan todas las reglas de dominio antes de persistir (AGENTS.md 3.5).
    const nombre = NombreEjercicio.crear(input.nombre);
    const imagen = ImagenEjercicio.crear(input.imagen);

    const grupoId = Number(input.grupoMuscularId);
    if (!Number.isInteger(grupoId) || grupoId <= 0) {
      throw new GrupoMuscularIdInvalidoError();
    }

    const grupo = await this.grupoMuscularRepository.buscarPorId(grupoId);
    if (!grupo) {
      throw new GrupoMuscularNoEncontradoError(grupoId);
    }

    const existentes = await this.ejercicioRepository.buscarTodos();
    const duplicado = existentes.find((e) => e.nombre.equals(nombre));
    if (duplicado) {
      throw new EjercicioYaExisteAlCrearError();
    }

    const ejercicio = Ejercicio.crear({
      id: 0,
      nombre,
      descripcion: input.descripcion ?? null,
      grupoMuscularId: grupoId,
    });

    const guardado = await this.ejercicioRepository.guardar(ejercicio);

    try {
      const imagenUrl = await this.storage.subirImagen(
        guardado.id,
        imagen.archivo,
      );
      guardado.actualizarImagen(imagenUrl);
      const actualizado = await this.ejercicioRepository.guardar(guardado);

      return {
        id: actualizado.id,
        nombre: actualizado.nombre.valor,
        descripcion: actualizado.descripcion,
        imagen: imagenUrl,
        grupo_muscular_id: actualizado.grupoMuscularId,
        message: 'Ejercicio registrado correctamente.',
      };
    } catch (error) {
      // Compensacion: si falla la subida a Storage, no queda un ejercicio sin imagen.
      await this.ejercicioRepository.eliminar(guardado.id);
      throw error;
    }
  }
}
