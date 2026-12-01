import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard, Roles, RolesGuard } from '../../auth';
import { ListarClientes } from '../application/listar-clientes';
import { ListarClientesQueryDto } from './dto/listar-clientes.query.dto';
import { ROLES_GESTION_CLIENTES } from './roles-gestion-clientes';

@Controller('clientes')
export class ClientesController {
  constructor(private readonly listarClientes: ListarClientes) {}

  // CU3 Consultar clientes. GET /clientes?estado=creado|activo|baja
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(...ROLES_GESTION_CLIENTES)
  @Get()
  listar(@Query() query: ListarClientesQueryDto) {
    return this.listarClientes.ejecutar(query.estado);
  }
}
