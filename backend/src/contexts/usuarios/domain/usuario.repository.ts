import { Usuario } from './usuario';
import { Email } from './value-objects/email.vo';
import { UserStatus } from './value-objects/estado-usuario.vo';

export interface UsuarioRepository {
  guardar(usuario: Usuario): Promise<Usuario>;
  buscarPorId(id: number): Promise<Usuario | null>;
  buscarPorEmail(email: Email): Promise<Usuario | null>;
  buscarPendientes(): Promise<Usuario[]>;
  buscarClientesActivos(): Promise<Usuario[]>;
  buscarTodos(): Promise<Usuario[]>;
  // CU3: solo clientes (no administradores), con filtro opcional por estado.
  buscarClientes(estado?: UserStatus): Promise<Usuario[]>;
  eliminar(id: number): Promise<boolean>;
}

export const USUARIO_REPOSITORY = Symbol('USUARIO_REPOSITORY');
