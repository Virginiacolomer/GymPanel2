import { Inject, Injectable } from '@nestjs/common';
import { USUARIOS_QUERY, UserStatus, type UsuariosQuery } from '../../usuarios';
import { ClienteDePlan } from '../domain/asignacion-de-plan';
import { ClientesDePlanes } from '../application/puertos/clientes-de-planes';

@Injectable()
export class UsuariosClientesDePlanes implements ClientesDePlanes {
  constructor(
    @Inject(USUARIOS_QUERY) private readonly usuarios: UsuariosQuery,
  ) {}

  async buscar(clienteId: number): Promise<ClienteDePlan | null> {
    const estado = await this.usuarios.buscarEstadoPorId(clienteId);
    if (estado === null) {
      return null;
    }
    return { id: clienteId, activo: estado === UserStatus.ACTIVO };
  }
}
