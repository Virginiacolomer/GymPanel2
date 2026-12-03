import {
  ProhibidoError,
  ReglaDeNegocioError,
} from '../../../shared/domain/domain-error';

export class ClienteSinPlanVigenteError extends ReglaDeNegocioError {
  constructor() {
    super('No tenés un plan asignado.');
  }
}

export class DiaPlanInvalidoError extends ReglaDeNegocioError {
  constructor(numeroDia: number) {
    super(`El día ${numeroDia} no pertenece al plan vigente.`);
  }
}

export class EjercicioFueraDelDiaError extends ReglaDeNegocioError {
  constructor(ejercicioId: number, numeroDia: number) {
    super(
      `El ejercicio ${ejercicioId} no pertenece al día ${numeroDia} del plan vigente.`,
    );
  }
}

export class EjercicioDuplicadoEnSesionError extends ReglaDeNegocioError {
  constructor(ejercicioId: number) {
    super(`El ejercicio ${ejercicioId} está repetido en la sesión.`);
  }
}

export class SesionSinEjerciciosError extends ReglaDeNegocioError {
  constructor() {
    super('La sesión debe incluir al menos un ejercicio realizado.');
  }
}

export class CantidadInvalidaError extends ReglaDeNegocioError {
  constructor(campo: string) {
    super(`La cantidad de ${campo} debe ser un número entero mayor a 0.`);
  }
}

export class CargaInvalidaError extends ReglaDeNegocioError {
  constructor() {
    super('La carga debe ser un número mayor o igual a 0 kg.');
  }
}

export class FechaSesionInvalidaError extends ReglaDeNegocioError {
  constructor(motivo: string) {
    super(motivo);
  }
}

export class ClienteAjenoError extends ProhibidoError {
  constructor() {
    super('No tenés permiso para registrar sesiones de otro cliente.');
  }
}

export class SesionInmutableError extends ProhibidoError {
  constructor() {
    super('No podés modificar sesiones de clientes.');
  }
}

export class RangoFechasInvalidoError extends ReglaDeNegocioError {
  constructor(motivo: string) {
    super(motivo);
  }
}

export class HistorialAjenoError extends ProhibidoError {
  constructor() {
    super('No tenés permiso para consultar el historial de otro cliente.');
  }
}
