import { Inject, Injectable } from '@nestjs/common';
import { EvaluacionAjenaError } from '../domain/errores-progreso';
import { EvaluacionFisica } from '../domain/evaluacion-fisica';
import {
  EVALUACION_FISICA_REPOSITORY,
  EvaluacionFisicaRepository,
} from '../domain/evaluacion-fisica.repository';

export interface RegistrarEvaluacionFisicaInput {
  clienteIdAutenticado: number;
  clienteIdSolicitado: number;
  pesoCorporalKg: number;
  cinturaCm?: number | null;
  masaMagraKg?: number | null;
  notas?: string | null;
}

// Caso de uso de escritura CU11 (HU-011): autocarga opcional y privada del cliente.
@Injectable()
export class RegistrarEvaluacionFisica {
  constructor(
    @Inject(EVALUACION_FISICA_REPOSITORY)
    private readonly repo: EvaluacionFisicaRepository,
  ) {}

  async ejecutar(
    input: RegistrarEvaluacionFisicaInput,
  ): Promise<EvaluacionFisica> {
    if (input.clienteIdAutenticado !== input.clienteIdSolicitado) {
      throw new EvaluacionAjenaError();
    }

    const evaluacion = EvaluacionFisica.crear({
      clienteId: input.clienteIdSolicitado,
      pesoCorporalKg: input.pesoCorporalKg,
      cinturaCm: input.cinturaCm,
      masaMagraKg: input.masaMagraKg,
      notas: input.notas,
      fecha: new Date(),
    });

    return this.repo.guardar(evaluacion);
  }
}
