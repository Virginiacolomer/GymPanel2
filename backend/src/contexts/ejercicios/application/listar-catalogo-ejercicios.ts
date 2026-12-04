import { Inject, Injectable } from '@nestjs/common';
import {
  EJERCICIO_REPOSITORY,
  EjercicioRepository,
} from '../domain/ejercicio.repository';

export interface EjercicioCatalogoRespuesta {
  id: number;
  nombre: string;
  descripcion: string | null;
  imagen: string | null;
  grupo_muscular_id: number | null;
}

// CU1 Consultar ejercicios (modelo de lectura: no modifica estado ni dispara eventos).
@Injectable()
export class ListarCatalogoEjercicios {
  constructor(
    @Inject(EJERCICIO_REPOSITORY)
    private readonly ejercicioRepository: EjercicioRepository,
  ) {}

  async ejecutar(filtroNombre?: string): Promise<EjercicioCatalogoRespuesta[]> {
    const items = await this.ejercicioRepository.buscarCatalogo(filtroNombre);

    return items.map((item) => ({
      id: item.id,
      nombre: item.nombre,
      descripcion: item.descripcion,
      imagen: item.imagen,
      grupo_muscular_id: item.grupoMuscularId,
    }));
  }
}
