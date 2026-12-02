import { UserRole } from '../../usuarios';

// Roles habilitados para gestionar y consultar el catalogo de ejercicios (CU1/CU2).
// Cuando se incorpore UserRole.ENTRENADOR (HU-005), se agrega aca en una sola linea.
export const ROLES_GESTION_EJERCICIOS: UserRole[] = [UserRole.ADMIN];
