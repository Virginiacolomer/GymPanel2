import { Usuario } from '../../domain/usuario';
import { UserStatus } from '../../domain/value-objects/estado-usuario.vo';

// Modelo de lectura de CU3. No incluye la contrasena ni el rol (son todos
// clientes). dias_semana en null si el cliente no lo tiene cargado (DT-16).
export interface ClienteRespuesta {
  id: number;
  nombre: string;
  apellido: string;
  dni: string;
  email: string;
  estado: UserStatus;
  dias_semana: number | null;
}

export function mapearAClienteRespuesta(usuario: Usuario): ClienteRespuesta {
  return {
    id: usuario.id,
    nombre: usuario.nombre,
    apellido: usuario.apellido,
    dni: usuario.dni,
    email: usuario.email.valor,
    estado: usuario.estado.valor,
    dias_semana: usuario.diasPorSemana?.valor ?? null,
  };
}
