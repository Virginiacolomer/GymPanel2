import { Inject, Injectable } from '@nestjs/common';
import { PLANES_QUERY, type PlanesQuery } from '../../planes/contrato';
import {
  EJERCICIO_REPOSITORY,
  EjercicioRepository,
} from '../domain/ejercicio.repository';
import {
  EjercicioEnUsoError,
  EjercicioNoEncontradoError,
} from '../domain/errores-ejercicios';

export interface EjercicioEliminadoResultado {
  id: number;
  message: string;
}

@Injectable()
export class EliminarEjercicio {
  constructor(
    @Inject(EJERCICIO_REPOSITORY)
    private readonly ejercicioRepository: EjercicioRepository,
    @Inject(PLANES_QUERY)
    private readonly planesQuery: PlanesQuery,
  ) {}

  async ejecutar(id: number): Promise<EjercicioEliminadoResultado> {
    const ejercicio = await this.ejercicioRepository.buscarPorId(id);
    if (!ejercicio) {
      throw new EjercicioNoEncontradoError(id);
    }

    const enUso = await this.planesQuery.estaEjercicioEnUso(id);
    if (enUso) {
      throw new EjercicioEnUsoError();
    }

    await this.ejercicioRepository.eliminar(id);

    return {
      id,
      message: 'Ejercicio eliminado correctamente.',
    };
  }
}
