import { UserRole } from '../domain/value-objects/rol.vo';

// Quienes pueden consultar clientes y cambiar su estado (activar, dar de baja,
// reactivar). Segun el acuerdo del equipo (Paso 12, decision a) tambien lo
// hara el Entrenador: cuando exista UserRole.ENTRENADOR (CU5) se agrega aca y
// todos los endpoints de gestion de clientes lo toman.
export const ROLES_GESTION_CLIENTES: UserRole[] = [UserRole.ADMIN];
