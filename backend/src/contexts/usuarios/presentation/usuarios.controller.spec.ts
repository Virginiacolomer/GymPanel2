import 'reflect-metadata';
import { UserRole } from '../domain/value-objects/rol.vo';
import { UserStatus } from '../domain/value-objects/estado-usuario.vo';
import { RegistrarUsuario } from '../application/registrar-usuario';
import { RegistrarEntrenador } from '../application/registrar-entrenador';
import { CambiarEstadoUsuario } from '../application/cambiar-estado-usuario';
import { ListarUsuariosPendientes } from '../application/listar-usuarios-pendientes';
import { ListarClientesActivos } from '../application/listar-clientes-activos';
import { ObtenerUsuario } from '../application/obtener-usuario';
import { ListarTodosLosUsuarios } from '../application/listar-todos-los-usuarios';
import { EliminarUsuario } from '../application/eliminar-usuario';
import { UsuariosController } from './usuarios.controller';

describe('HU-004 / HU-005: UsuariosController', () => {
  const crearController = () => {
    const ejecutarRegistrarUsuario = jest.fn();
    const ejecutarRegistrarEntrenador = jest.fn();
    const registrarUsuario = {
      ejecutar: ejecutarRegistrarUsuario,
    } as unknown as RegistrarUsuario;
    const registrarEntrenador = {
      ejecutar: ejecutarRegistrarEntrenador,
    } as unknown as RegistrarEntrenador;

    const controller = new UsuariosController(
      registrarUsuario,
      registrarEntrenador,
      {} as CambiarEstadoUsuario,
      {} as ListarUsuariosPendientes,
      {} as ListarClientesActivos,
      {} as ObtenerUsuario,
      {} as ListarTodosLosUsuarios,
      {} as EliminarUsuario,
    );

    return {
      controller,
      ejecutarRegistrarUsuario,
      ejecutarRegistrarEntrenador,
    };
  };

  describe('HU-004: POST /users (create)', () => {
    it('delega en RegistrarUsuario mapeando dias_semana a diasPorSemana', async () => {
      const { controller, ejecutarRegistrarUsuario } = crearController();
      const esperado = {
        id: 1,
        nombre: 'Tomas',
        apellido: 'Ferreyra',
        dni: '38123456',
        email: 'tomas@mail.com',
        role: UserRole.CLIENTE,
        estado: UserStatus.CREADO,
        planEntrenamientoId: null,
      };
      ejecutarRegistrarUsuario.mockResolvedValue(esperado);

      const resultado = await controller.create({
        nombre: 'Tomas',
        apellido: 'Ferreyra',
        dni: '38123456',
        email: 'tomas@mail.com',
        password: 'Password123',
        dias_semana: 3,
      });

      expect(ejecutarRegistrarUsuario).toHaveBeenCalledWith({
        nombre: 'Tomas',
        apellido: 'Ferreyra',
        dni: '38123456',
        email: 'tomas@mail.com',
        password: 'Password123',
        diasPorSemana: 3,
      });
      expect(resultado).toEqual(esperado);
    });
  });

  describe('HU-005: POST /users/entrenadores (createEntrenador)', () => {
    it('delega en RegistrarEntrenador y devuelve el entrenador activo', async () => {
      const { controller, ejecutarRegistrarEntrenador } = crearController();
      const esperado = {
        id: 15,
        nombre: 'Lucia',
        apellido: 'Mendez',
        dni: '37654321',
        email: 'lucia@mail.com',
        role: UserRole.ENTRENADOR,
        estado: UserStatus.ACTIVO,
        planEntrenamientoId: null,
      };
      ejecutarRegistrarEntrenador.mockResolvedValue(esperado);

      const dto = {
        nombre: 'Lucia',
        apellido: 'Mendez',
        dni: '37654321',
        email: 'lucia@mail.com',
        password: 'Password123',
      };
      const resultado = await controller.createEntrenador(dto);

      expect(ejecutarRegistrarEntrenador).toHaveBeenCalledWith(dto);
      expect(resultado).toEqual(esperado);
    });

    it('declara @Roles(ENTRENADOR), @MensajeSinPermiso y @UseGuards en createEntrenador (R2)', () => {
      const metodo = Object.getOwnPropertyDescriptor(
        UsuariosController.prototype,
        'createEntrenador',
      )?.value as object;

      const roles = Reflect.getMetadata('roles', metodo) as UserRole[];
      const mensajeSinPermiso = Reflect.getMetadata(
        'mensajeSinPermiso',
        metodo,
      ) as string;
      const guards = Reflect.getMetadata('__guards__', metodo) as unknown[];

      expect(roles).toEqual([UserRole.ENTRENADOR]);
      expect(mensajeSinPermiso).toBe(
        'No tienes permisos para registrar entrenadores.',
      );
      expect(guards).toHaveLength(2);
    });
  });
});
