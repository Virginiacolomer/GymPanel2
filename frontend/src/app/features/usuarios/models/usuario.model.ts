// Estado del cliente (CU3): CREADO -> ACTIVO -> BAJA. Las reglas de las
// transiciones las valida el backend.
export type UserStatus = 'creado' | 'activo' | 'baja';

export interface UsuarioPendienteItem {
  id: number;
  nombre: string;
  apellido: string;
  dni: string;
  estado: UserStatus;
}

export interface ActiveClientUserItem {
  id: number;
  nombre: string;
  apellido: string;
  dni: string;
  email: string;
  estado: UserStatus;
}

// Fila de CU3 (GET /clientes).
export interface ClienteItem {
  id: number;
  nombre: string;
  apellido: string;
  dni: string;
  email: string;
  estado: UserStatus;
  dias_semana?: number | null;
}

// Payload y respuesta de CU5 (POST /users/entrenadores).
export interface RegistrarEntrenadorPayload {
  nombre: string;
  apellido: string;
  dni: string;
  email: string;
  password: string;
}

export interface EntrenadorRegistrado {
  id: number;
  nombre: string;
  apellido: string;
  dni: string;
  email: string;
  role: 'ENTRENADOR';
  estado: UserStatus;
  planEntrenamientoId: number | null;
}
