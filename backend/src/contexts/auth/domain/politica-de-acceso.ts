import { UserStatus } from '../../usuarios/contrato';
import {
  CuentaDadaDeBajaError,
  CuentaNoActivaError,
  UsuarioDelTokenInexistenteError,
} from './errores-autenticacion';

// Regla: solo un usuario ACTIVO puede iniciar sesion. Un usuario recien
// registrado queda CREADO hasta que lo activan (R9), y uno dado de BAJA no
// puede entrar (R8).
export function asegurarQuePuedeIniciarSesion(estado: UserStatus): void {
  if (estado === UserStatus.BAJA) {
    throw new CuentaDadaDeBajaError();
  }
  if (estado !== UserStatus.ACTIVO) {
    throw new CuentaNoActivaError();
  }
}

// Regla: en cada request se vuelve a mirar el estado actual del usuario, no el
// que tenia al iniciar sesion. Asi un cliente dado de baja con la sesion
// abierta queda bloqueado enseguida (R8, E11), sin esperar a que venza el token.
// `null` significa que el usuario del token ya no existe.
export function asegurarQuePuedeOperar(estado: UserStatus | null): void {
  if (estado === null) {
    throw new UsuarioDelTokenInexistenteError();
  }
  asegurarQuePuedeIniciarSesion(estado);
}
