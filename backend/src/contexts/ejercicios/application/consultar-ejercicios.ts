import { Inject, Injectable } from '@nestjs/common';
import {
  EJERCICIO_REPOSITORY,
  EjercicioRepository,
} from '../domain/ejercicio.repository';
import { EjerciciosQuery } from './puertos/ejercicios.query';

// Implementacion de EjerciciosQuery sobre el repositorio de ejercicios.
@Injectable()
export class ConsultarEjercicios implements EjerciciosQuery {
  constructor(
    @Inject(EJERCICIO_REPOSITORY)
    private readonly ejercicios: EjercicioRepository,
  ) {}

  async buscarNombrePorId(id: number): Promise<string | null> {
    const ejercicio = await this.ejercicios.buscarPorId(id);
    return ejercicio ? ejercicio.nombre.valor : null;
  }
}
