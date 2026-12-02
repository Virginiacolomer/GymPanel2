import {
  ConflictoError,
  NoEncontradoError,
  ReglaDeNegocioError,
} from '../../../shared/domain/domain-error';

export class EmailYaRegistradoError extends ConflictoError {
  constructor() {
    super('El correo electronico ya esta registrado.');
  }
}

// R5 / E4: el cliente va al gimnasio 3 o 5 dias por semana.
export class DiasPorSemanaInvalidosError extends ReglaDeNegocioError {
  constructor() {
    super('Los dias por semana deben ser 3 o 5.');
  }
}

export class UsuarioNoEncontradoError extends NoEncontradoError {
  constructor(id: number) {
    super(`No se encontro el usuario con id ${id}`);
  }
}

export class EstadoInvalidoError extends ReglaDeNegocioError {
  constructor() {
    super('Estado invalido.');
  }
}

// R9 y ciclo de estado del cliente: solo se permiten las transiciones
// CREADO -> ACTIVO (activar), ACTIVO -> BAJA (dar de baja) y
// BAJA -> ACTIVO (reactivar).
export class TransicionDeEstadoInvalidaError extends ReglaDeNegocioError {
  constructor(desde: string, hacia: string) {
    super(`No se puede pasar un cliente de ${desde} a ${hacia}.`);
  }
}

// Solo los clientes tienen ciclo de estado; un entrenador no se activa
// ni se da de baja desde la gestion de clientes.
export class SoloClientesCambianDeEstadoError extends ReglaDeNegocioError {
  constructor() {
    super('Solo se puede cambiar el estado de un cliente.');
  }
}

export class NombreInvalidoError extends ReglaDeNegocioError {
  constructor() {
    super(
      'El nombre solo puede contener letras, espacios, apostrofes y guiones.',
    );
  }
}

export class ApellidoInvalidoError extends ReglaDeNegocioError {
  constructor() {
    super(
      'El apellido solo puede contener letras, espacios, apostrofes y guiones.',
    );
  }
}

export class DniInvalidoError extends ReglaDeNegocioError {
  constructor() {
    super('El DNI debe tener 7 u 8 digitos, sin puntos.');
  }
}
