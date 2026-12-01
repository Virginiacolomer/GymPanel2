import { ClienteDePlan } from '../../domain/asignacion-de-plan';

// Lo que Planes necesita del contexto Usuarios para asignar un plan. La
// implementacion usa el puerto UsuariosQuery; Planes no conoce la entidad User.
export const CLIENTES_DE_PLANES = Symbol('CLIENTES_DE_PLANES');

export interface ClientesDePlanes {
  // null si el usuario no existe.
  buscar(clienteId: number): Promise<ClienteDePlan | null>;
}
