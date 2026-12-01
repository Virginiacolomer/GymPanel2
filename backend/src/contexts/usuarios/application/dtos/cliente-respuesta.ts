import { Usuario } from '../../domain/usuario';
import { UserStatus } from '../../domain/value-objects/estado-usuario.vo';

// Modelo de lectura de CU3. No incluye la contrasena ni el rol (son todos
// clientes). dias_semana se suma cuando exista en el dominio (CU4, R5).
export interface ClienteRespuesta {
  id: number;
  nombre: string;
  apellido: string;
  dni: string;
  email: string;
  estado: UserStatus;
}

export function mapearAClienteRespuesta(usuario: Usuario): ClienteRespuesta {
  return {
    id: usuario.id,
    nombre: usuario.nombre,
    apellido: usuario.apellido,
    dni: usuario.dni,
    email: usuario.email.valor,
    estado: usuario.estado.valor,
  };
}
