import {
  NoEncontradoError,
  ReglaDeNegocioError,
} from '../../../shared/domain/domain-error';

export class PlanNoEncontradoError extends NoEncontradoError {
  constructor(id: number) {
    super(`No se encontro el plan de entrenamiento con id ${id}`);
  }
}

// El usuario al que se le asigna o consulta el plan no existe.
export class UsuarioNoEncontradoError extends NoEncontradoError {
  constructor(userId: number) {
    super(`No se encontro el usuario con id ${userId}`);
  }
}

// La semana enviada no respeta la forma del plan (7 posiciones, dias activos,
// ejercicios alineados con repeticiones). El mensaje dice que dia fallo.
export class SemanaInvalidaError extends ReglaDeNegocioError {
  constructor(message: string) {
    super(message);
  }
}

// Series, repeticiones o carga fuera de rango (Paso 7: Cantidad > 0, Peso >= 0).
export class PrescripcionInvalidaError extends ReglaDeNegocioError {
  constructor(message: string) {
    super(message);
  }
}

// R6 / E5: cada ejercicio aparece una sola vez dentro del plan. El dominio
// solo conoce el id; el caso de uso agrega el nombre (catalogo de Ejercicios)
// para el mensaje de E5.
export class EjercicioRepetidoEnPlanError extends ReglaDeNegocioError {
  constructor(
    readonly ejercicioId: number,
    nombre?: string,
  ) {
    super(
      nombre
        ? `El ejercicio "${nombre}" ya está en el plan.`
        : `El ejercicio con id ${ejercicioId} ya está en el plan.`,
    );
  }
}

// R4 / E3: el plan no puede tener mas dias que los que el cliente va al gimnasio.
export class PlanExcedeDiasDelClienteError extends ReglaDeNegocioError {
  constructor(diasDelPlan: number, diasPorSemana: number) {
    super(
      `El plan tiene ${diasDelPlan} dias y el cliente asiste ${diasPorSemana} dias por semana.`,
    );
  }
}

// R9 / CA-006.6: no se asigna plan a un cliente CREADO o dado de BAJA.
export class ClienteNoActivoError extends ReglaDeNegocioError {
  constructor() {
    super('El cliente debe estar activo para recibir un plan.');
  }
}

// R10: una asignacion REEMPLAZADA es historial y no vuelve a cambiar.
export class AsignacionYaReemplazadaError extends ReglaDeNegocioError {
  constructor() {
    super('La asignacion del plan ya fue reemplazada.');
  }
}

export class PlanPredeterminadoNoSeEliminaError extends ReglaDeNegocioError {
  constructor() {
    super('Los planes predeterminados no se pueden eliminar.');
  }
}

export class PlanEditadoAsignadoNoSeEliminaError extends ReglaDeNegocioError {
  constructor() {
    super('No se puede eliminar un plan editado que esta asignado a usuarios.');
  }
}

export class PlanEnHistorialNoSeEliminaError extends ReglaDeNegocioError {
  constructor() {
    super(
      'No se puede eliminar un plan que forma parte del historial de un cliente.',
    );
  }
}

export class PlanEditadoNoCreadoError extends ReglaDeNegocioError {
  constructor() {
    super('No se pudo crear el plan editado para el usuario.');
  }
}
