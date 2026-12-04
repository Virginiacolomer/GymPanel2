import { UserRole } from '../../domain/value-objects/rol.vo';
import { UserStatus } from '../../domain/value-objects/estado-usuario.vo';

export const USUARIOS_QUERY = Symbol('USUARIOS_QUERY');

export interface UsuarioConCredenciales {
  id: number;
  nombre: string;
  apellido: string;
  dni: string;
  email: string;
  role: UserRole;
  estado: UserStatus;
  planEntrenamientoId: number | null;
  passwordHash: string;
}

// Lo que Planes necesita para asignar un plan (CU6): el estado (R9) y los
// dias por semana (R4), null si el cliente no los tiene cargados.
export interface ClienteParaPlan {
  estado: UserStatus;
  diasPorSemana: number | null;
}

export interface UsuariosQuery {
  buscarPorEmail(email: string): Promise<UsuarioConCredenciales | null>;
  // Estado actual del usuario, o null si ya no existe. Lo usa Auth en cada
  // request para bloquear a los clientes dados de baja (R8).
  buscarEstadoPorId(id: number): Promise<UserStatus | null>;
  // null si el usuario no existe.
  buscarClienteParaPlan(id: number): Promise<ClienteParaPlan | null>;
}

export { UserRole, UserStatus };
