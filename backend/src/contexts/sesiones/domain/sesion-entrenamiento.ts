import { Entity } from '../../../shared/domain/entity';
import type { PlanVigente } from '../../planes/contrato';
import {
  EjercicioRealizado,
  EjercicioRealizadoInput,
} from './ejercicio-realizado.vo';
import {
  DiaPlanInvalidoError,
  EjercicioDuplicadoEnSesionError,
  EjercicioFueraDelDiaError,
  SesionSinEjerciciosError,
} from './errores-sesiones';
import { FechaSesion } from './fecha-sesion.vo';

export interface CrearSesionInput {
  clienteId: number;
  planVigente: PlanVigente;
  numeroDia: number;
  fecha: FechaSesion;
  ejercicios: EjercicioRealizadoInput[];
}

export interface SesionEntrenamientoProps {
  id: number;
  clienteId: number;
  planId: number;
  numeroDia: number;
  fecha: FechaSesion;
  ejerciciosRealizados: ReadonlyArray<EjercicioRealizado>;
}

// Agregado raiz del Core Domain (Sesiones). Es estrictamente inmutable: solo
// nace con crear() o reconstituir() y no expone metodos de edicion ni borrado
// (R7, E10, CA-008.10).
export class SesionEntrenamiento extends Entity<number> {
  readonly clienteId: number;
  readonly planId: number;
  readonly numeroDia: number;
  readonly fecha: FechaSesion;
  readonly ejerciciosRealizados: ReadonlyArray<EjercicioRealizado>;

  private constructor(props: SesionEntrenamientoProps) {
    super(props.id);
    this.clienteId = props.clienteId;
    this.planId = props.planId;
    this.numeroDia = props.numeroDia;
    this.fecha = props.fecha;
    this.ejerciciosRealizados = Object.freeze([...props.ejerciciosRealizados]);
  }

  static crear(input: CrearSesionInput): SesionEntrenamiento {
    const diaDelPlan = input.planVigente.dias.find(
      (dia) => dia.numeroDia === input.numeroDia,
    );
    if (!diaDelPlan) {
      throw new DiaPlanInvalidoError(input.numeroDia);
    }

    if (!Array.isArray(input.ejercicios) || input.ejercicios.length === 0) {
      throw new SesionSinEjerciciosError();
    }

    // Decision 2A: se permite sesion parcial (al menos 1 ejercicio), pero cada
    // ejercicio registrado debe pertenecer al dia elegido del plan y no
    // repetirse dentro de la misma sesion (CA-008.5).
    const ejerciciosPermitidos = new Set(
      diaDelPlan.ejercicios.map((ejercicio) => ejercicio.ejercicioId),
    );
    const ejerciciosVistos = new Set<number>();
    const realizados: EjercicioRealizado[] = [];

    for (const item of input.ejercicios) {
      const ejercicioRealizado = EjercicioRealizado.crear(item);

      if (!ejerciciosPermitidos.has(ejercicioRealizado.ejercicioId)) {
        throw new EjercicioFueraDelDiaError(
          ejercicioRealizado.ejercicioId,
          input.numeroDia,
        );
      }

      if (ejerciciosVistos.has(ejercicioRealizado.ejercicioId)) {
        throw new EjercicioDuplicadoEnSesionError(
          ejercicioRealizado.ejercicioId,
        );
      }

      ejerciciosVistos.add(ejercicioRealizado.ejercicioId);
      realizados.push(ejercicioRealizado);
    }

    return new SesionEntrenamiento({
      id: 0,
      clienteId: input.clienteId,
      planId: input.planVigente.planId,
      numeroDia: input.numeroDia,
      fecha: input.fecha,
      ejerciciosRealizados: realizados,
    });
  }

  static reconstituir(props: SesionEntrenamientoProps): SesionEntrenamiento {
    return new SesionEntrenamiento(props);
  }
}
