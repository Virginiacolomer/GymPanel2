import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard, MensajeSinPermiso, Roles, RolesGuard } from '../../auth';
import { UserRole } from '../domain/value-objects/rol.vo';
import { CreateUserDto } from './dto/create-user.dto';
import { RegistrarEntrenadorDto } from './dto/registrar-entrenador.dto';
import { UpdateUserStatusDto } from './dto/update-user-status.dto';
import { RegistrarUsuario } from '../application/registrar-usuario';
import { RegistrarEntrenador } from '../application/registrar-entrenador';
import { CambiarEstadoUsuario } from '../application/cambiar-estado-usuario';
import { ListarUsuariosPendientes } from '../application/listar-usuarios-pendientes';
import { ListarClientesActivos } from '../application/listar-clientes-activos';
import { ObtenerUsuario } from '../application/obtener-usuario';
import { ListarTodosLosUsuarios } from '../application/listar-todos-los-usuarios';
import { EliminarUsuario } from '../application/eliminar-usuario';
import { ROLES_GESTION_CLIENTES } from './roles-gestion-clientes';

@Controller('users')
export class UsuariosController {
  constructor(
    private readonly registrarUsuario: RegistrarUsuario,
    private readonly registrarEntrenador: RegistrarEntrenador,
    private readonly cambiarEstadoUsuario: CambiarEstadoUsuario,
    private readonly listarPendientes: ListarUsuariosPendientes,
    private readonly listarClientesActivos: ListarClientesActivos,
    private readonly obtenerUsuario: ObtenerUsuario,
    private readonly listarTodos: ListarTodosLosUsuarios,
    private readonly eliminarUsuario: EliminarUsuario,
  ) {}

  @Post()
  async create(@Body() createUserDto: CreateUserDto) {
    const { dias_semana, ...datos } = createUserDto;
    return await this.registrarUsuario.ejecutar({
      ...datos,
      diasPorSemana: dias_semana,
    });
  }

  // CU5 / R2: solo un entrenador autenticado puede dar de alta a otro entrenador.
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ENTRENADOR)
  @MensajeSinPermiso('No tienes permisos para registrar entrenadores.')
  @Post('entrenadores')
  async createEntrenador(@Body() dto: RegistrarEntrenadorDto) {
    return await this.registrarEntrenador.ejecutar(dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ENTRENADOR)
  @Get()
  findAll() {
    return this.listarTodos.ejecutar();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(...ROLES_GESTION_CLIENTES)
  @Get('pendientes')
  findPending() {
    return this.listarPendientes.ejecutar();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(...ROLES_GESTION_CLIENTES)
  @Get('clientes-activos')
  findActiveClients() {
    return this.listarClientesActivos.ejecutar();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ENTRENADOR)
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.obtenerUsuario.ejecutar(+id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(...ROLES_GESTION_CLIENTES)
  @Patch(':id/estado')
  updateEstado(@Param('id') id: string, @Body() body: UpdateUserStatusDto) {
    return this.cambiarEstadoUsuario.ejecutar(+id, body.estado);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ENTRENADOR)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.eliminarUsuario.ejecutar(+id);
  }
}
