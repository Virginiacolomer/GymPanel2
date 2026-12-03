import {
  NoAutorizadoError,
  NoEncontradoError,
  ProhibidoError,
} from '../../../shared/domain/domain-error';

// Motivos por los que se rechaza un inicio de sesion. Cada uno fija su mensaje
// para que sea el mismo en toda la app.

export class EmailNoRegistradoError extends NoEncontradoError {
  constructor() {
    super('El correo electronico no esta registrado.');
  }
}

export class ContrasenaIncorrectaError extends NoAutorizadoError {
  constructor() {
    super('La contrasena es incorrecta.');
  }
}

export class CuentaNoActivaError extends ProhibidoError {
  constructor() {
    super(
      'Usuario pendiente de activación por un entrenador, consultar personalmente en el gimnasio',
    );
  }
}

// R8: un cliente dado de baja no puede iniciar sesion ni operar.
export class CuentaDadaDeBajaError extends ProhibidoError {
  constructor() {
    super('El cliente esta dado de baja.');
  }
}

// El token es valido pero el usuario ya no existe (por ejemplo, se elimino).
export class UsuarioDelTokenInexistenteError extends NoAutorizadoError {
  constructor() {
    super('Token invalido o expirado.');
  }
}
