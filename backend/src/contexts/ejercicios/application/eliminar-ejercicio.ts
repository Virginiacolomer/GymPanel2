import { Inject, Injectable } from '@nestjs/common';
import {
  USO_EJERCICIO_EN_PLANES_QUERY,
  type UsoEjercicioEnPlanesQuery,
} from '../../planes/contrato';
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
    @Inject(USO_EJERCICIO_EN_PLANES_QUERY)
    private readonly usoEjercicioEnPlanes: UsoEjercicioEnPlanesQuery,
  ) {}

  async ejecutar(id: number): Promise<EjercicioEliminadoResultado> {
    const ejercicio = await this.ejercicioRepository.buscarPorId(id);
    if (!ejercicio) {
      throw new EjercicioNoEncontradoError(id);
    }

    const enUso = await this.usoEjercicioEnPlanes.estaEjercicioEnUso(id);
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
