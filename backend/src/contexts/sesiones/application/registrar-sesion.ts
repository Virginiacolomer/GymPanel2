import { Inject, Injectable } from '@nestjs/common';
import { PLANES_QUERY, PlanesQuery } from '../../planes/contrato';
import { EjercicioRealizadoInput } from '../domain/ejercicio-realizado.vo';
import {
  ClienteAjenoError,
  ClienteSinPlanVigenteError,
} from '../domain/errores-sesiones';
import { FechaSesion } from '../domain/fecha-sesion.vo';
import { SesionEntrenamiento } from '../domain/sesion-entrenamiento';
import {
  SESION_REPOSITORY,
  SesionRepository,
} from '../domain/sesion.repository';

export interface RegistrarSesionInput {
  clienteIdAutenticado: number;
  clienteIdSolicitado?: number;
  numeroDia: number;
  ejercicios: EjercicioRealizadoInput[];
}

// Caso de uso CU8 (HU-008): registra una sesion de entrenamiento inmutable
// sobre el plan vigente del cliente autenticado.
@Injectable()
export class RegistrarSesion {
  constructor(
    @Inject(PLANES_QUERY)
    private readonly planes: PlanesQuery,
    @Inject(SESION_REPOSITORY)
    private readonly sesiones: SesionRepository,
  ) {}

  async ejecutar(input: RegistrarSesionInput): Promise<SesionEntrenamiento> {
    if (
      input.clienteIdSolicitado !== undefined &&
      input.clienteIdSolicitado !== input.clienteIdAutenticado
    ) {
      throw new ClienteAjenoError();
    }

    const planVigente = await this.planes.buscarPlanVigente(
      input.clienteIdAutenticado,
    );
    if (!planVigente) {
      throw new ClienteSinPlanVigenteError();
    }

    const sesion = SesionEntrenamiento.crear({
      clienteId: input.clienteIdAutenticado,
      planVigente,
      numeroDia: input.numeroDia,
      fecha: FechaSesion.ahora(),
      ejercicios: input.ejercicios,
    });

    return this.sesiones.guardar(sesion);
  }
}
