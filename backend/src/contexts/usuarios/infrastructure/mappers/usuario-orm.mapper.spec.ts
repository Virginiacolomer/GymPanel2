import { Usuario } from '../../domain/usuario';
import { DiasPorSemana } from '../../domain/value-objects/dias-por-semana.vo';
import { Email } from '../../domain/value-objects/email.vo';
import {
  EstadoUsuario,
  UserStatus,
} from '../../domain/value-objects/estado-usuario.vo';
import { Rol, UserRole } from '../../domain/value-objects/rol.vo';
import { User } from '../entities/user.entity';
import { UsuarioOrmMapper } from './usuario-orm.mapper';

describe('HU-004 / HU-005: UsuarioOrmMapper', () => {
  describe('HU-004: mapeo de cliente en estado CREADO', () => {
    it('toDomain reconstituye un cliente con sus días por semana y password_hash', () => {
      const orm = new User();
      orm.id = 7;
      orm.nombre = 'Tomas';
      orm.apellido = 'Ferreyra';
      orm.dni = '38123456';
      orm.email = 'tomas@mail.com';
      orm.password_hash = '$2b$10$hash';
      orm.role = UserRole.CLIENTE;
      orm.estado = UserStatus.CREADO;
      orm.diasSemana = 3;
      orm.planEntrenamientoId = null;

      const domain = UsuarioOrmMapper.toDomain(orm);

      expect(domain.id).toBe(7);
      expect(domain.rol.esCliente()).toBe(true);
      expect(domain.estado.esCreado()).toBe(true);
      expect(domain.diasPorSemana?.valor).toBe(3);
      expect(domain.passwordHash).toBe('$2b$10$hash');
      expect(domain.planEntrenamientoId).toBeNull();
    });

    it('toOrm omite id cuando el cliente es nuevo (id = 0) y persiste diasSemana', () => {
      const domain = Usuario.nuevo({
        nombre: 'Tomas',
        apellido: 'Ferreyra',
        dni: '38123456',
        email: Email.crear('tomas@mail.com'),
        passwordHash: '$2b$10$hash',
        diasPorSemana: DiasPorSemana.crear(5),
      });

      const orm = UsuarioOrmMapper.toOrm(domain);

      expect(orm.id).toBeUndefined();
      expect(orm.role).toBe(UserRole.CLIENTE);
      expect(orm.estado).toBe(UserStatus.CREADO);
      expect(orm.diasSemana).toBe(5);
      expect(orm.password_hash).toBe('$2b$10$hash');
    });
  });

  describe('HU-005: mapeo de entrenador directamente ACTIVO', () => {
    it('toDomain reconstituye un entrenador activo sin días por semana', () => {
      const orm = new User();
      orm.id = 15;
      orm.nombre = 'Lucia';
      orm.apellido = 'Mendez';
      orm.dni = '37654321';
      orm.email = 'lucia@mail.com';
      orm.password_hash = '$2b$10$hash-coach';
      orm.role = UserRole.ENTRENADOR;
      orm.estado = UserStatus.ACTIVO;
      orm.diasSemana = null;
      orm.planEntrenamientoId = null;

      const domain = UsuarioOrmMapper.toDomain(orm);

      expect(domain.id).toBe(15);
      expect(domain.rol.esEntrenador()).toBe(true);
      expect(domain.estado.esActivo()).toBe(true);
      expect(domain.diasPorSemana).toBeNull();
    });

    it('toOrm conserva id > 0 y asigna diasSemana en null para un entrenador', () => {
      const domain = Usuario.reconstituir({
        id: 15,
        nombre: 'Lucia',
        apellido: 'Mendez',
        dni: '37654321',
        email: Email.crear('lucia@mail.com'),
        passwordHash: '$2b$10$hash-coach',
        rol: Rol.entrenador(),
        estado: EstadoUsuario.activo(),
        planEntrenamientoId: null,
        diasPorSemana: null,
      });

      const orm = UsuarioOrmMapper.toOrm(domain);

      expect(orm.id).toBe(15);
      expect(orm.role).toBe(UserRole.ENTRENADOR);
      expect(orm.estado).toBe(UserStatus.ACTIVO);
      expect(orm.diasSemana).toBeNull();
    });
  });
});
