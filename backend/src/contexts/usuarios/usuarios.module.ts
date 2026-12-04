import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HasherContrasenasModule } from '../../shared/infrastructure/hasher-contrasenas.module';
import { AuthGuardsModule } from '../auth';
import { User } from './infrastructure/entities/user.entity';
import {
  USUARIO_REPOSITORY,
  UsuarioRepository,
} from './domain/usuario.repository';
import { VerificadorEmailDisponible } from './domain/verificador-email-disponible';
import { TypeOrmUsuarioRepository } from './infrastructure/typeorm-usuario.repository';
import { USUARIOS_QUERY } from './application/puertos/usuarios.query';
import { TypeOrmUsuariosQuery } from './infrastructure/typeorm-usuarios.query';
import { UsuariosController } from './presentation/usuarios.controller';
import { ClientesController } from './presentation/clientes.controller';
import { ListarClientes } from './application/listar-clientes';
import { RegistrarUsuario } from './application/registrar-usuario';
import { RegistrarEntrenador } from './application/registrar-entrenador';
import { CambiarEstadoUsuario } from './application/cambiar-estado-usuario';
import { ListarUsuariosPendientes } from './application/listar-usuarios-pendientes';
import { ListarClientesActivos } from './application/listar-clientes-activos';
import { ObtenerUsuario } from './application/obtener-usuario';
import { ListarTodosLosUsuarios } from './application/listar-todos-los-usuarios';
import { EliminarUsuario } from './application/eliminar-usuario';

@Module({
  imports: [
    TypeOrmModule.forFeature([User]),
    AuthGuardsModule,
    HasherContrasenasModule,
  ],
  controllers: [UsuariosController, ClientesController],
  providers: [
    { provide: USUARIO_REPOSITORY, useClass: TypeOrmUsuarioRepository },
    { provide: USUARIOS_QUERY, useClass: TypeOrmUsuariosQuery },
    {
      provide: VerificadorEmailDisponible,
      useFactory: (repo: UsuarioRepository) =>
        new VerificadorEmailDisponible(repo),
      inject: [USUARIO_REPOSITORY],
    },
    RegistrarUsuario,
    RegistrarEntrenador,
    CambiarEstadoUsuario,
    ListarUsuariosPendientes,
    ListarClientesActivos,
    ObtenerUsuario,
    ListarTodosLosUsuarios,
    EliminarUsuario,
    ListarClientes,
  ],
  exports: [TypeOrmModule, USUARIOS_QUERY, USUARIO_REPOSITORY],
})
export class UsuariosModule {}
