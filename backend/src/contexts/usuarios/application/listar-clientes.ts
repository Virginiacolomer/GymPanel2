import { Inject, Injectable } from '@nestjs/common';
import {
  USUARIO_REPOSITORY,
  UsuarioRepository,
} from '../domain/usuario.repository';
import { UserStatus } from '../domain/value-objects/estado-usuario.vo';
import {
  ClienteRespuesta,
  mapearAClienteRespuesta,
} from './dtos/cliente-respuesta';

// CU3 Consultar clientes: listado de clientes con filtro opcional por estado
// (creado, activo o baja). Es una consulta: no cambia nada ni dispara eventos.
@Injectable()
export class ListarClientes {
  constructor(
    @Inject(USUARIO_REPOSITORY)
    private readonly usuarioRepository: UsuarioRepository,
  ) {}

  async ejecutar(estado?: UserStatus): Promise<ClienteRespuesta[]> {
    const clientes = await this.usuarioRepository.buscarClientes(estado);
    return clientes.map((cliente) => mapearAClienteRespuesta(cliente));
  }
}
