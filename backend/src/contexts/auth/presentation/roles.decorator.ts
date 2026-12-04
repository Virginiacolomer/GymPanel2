import { SetMetadata } from '@nestjs/common';
import { UserRole } from '../../usuarios/contrato';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);

export const MENSAJE_SIN_PERMISO_KEY = 'mensajeSinPermiso';

// Mensaje del 403 para una ruta, cuando un escenario lo pide textual (ej. E7:
// "No tenés permiso para crear planes."). Sin el decorador queda el generico.
export const MensajeSinPermiso = (mensaje: string) =>
  SetMetadata(MENSAJE_SIN_PERMISO_KEY, mensaje);
