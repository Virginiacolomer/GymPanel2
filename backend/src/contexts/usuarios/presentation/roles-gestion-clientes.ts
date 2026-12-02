import { UserRole } from '../domain/value-objects/rol.vo';

// Quienes pueden consultar clientes y cambiar su estado (activar, dar de baja,
// reactivar). Segun el acuerdo del equipo (Paso 12, decision a) corresponde al
// Entrenador (HU-005).
export const ROLES_GESTION_CLIENTES: UserRole[] = [UserRole.ENTRENADOR];
