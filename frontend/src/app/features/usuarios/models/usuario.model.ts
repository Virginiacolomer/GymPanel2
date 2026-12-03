// Estado del cliente (CU3): CREADO -> ACTIVO -> BAJA. Las reglas de las
// transiciones las valida el backend.
export type UserStatus = 'creado' | 'activo' | 'baja';

export interface AdminUserItem {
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
