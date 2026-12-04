import { Usuario } from './usuario';
import {
  DiasPorSemanaInvalidosError,
  SoloClientesCambianDeEstadoError,
  TransicionDeEstadoInvalidaError,
} from './errores-usuario';
import { DiasPorSemana } from './value-objects/dias-por-semana.vo';
import { Email } from './value-objects/email.vo';
import { EstadoUsuario, UserStatus } from './value-objects/estado-usuario.vo';
import { Rol, UserRole } from './value-objects/rol.vo';
import { ReglaDeNegocioError } from '../../../shared/domain/domain-error';

describe('Dominio de Usuario', () => {
  describe('Email Value Object', () => {
    it('normaliza a minusculas y elimina espacios en blanco', () => {
      const email = Email.crear('  Ana.Lopez@EJEMPLO.com  ');
      expect(email.valor).toBe('ana.lopez@ejemplo.com');
    });

    it('falla si el email no tiene @', () => {
      expect(() => Email.crear('email-invalido')).toThrow(ReglaDeNegocioError);
    });

    it('falla si el email es vacio', () => {
      expect(() => Email.crear('')).toThrow(ReglaDeNegocioError);
    });
  });

  describe('DiasPorSemana Value Object (R5)', () => {
    it('admite 3 o 5 dias', () => {
      expect(DiasPorSemana.crear(3).valor).toBe(3);
      expect(DiasPorSemana.crear(5).valor).toBe(5);
    });

    it('E4: rechaza cualquier otro valor', () => {
      for (const invalido of [0, 4, 7, 3.5]) {
        expect(() => DiasPorSemana.crear(invalido)).toThrow(
          new DiasPorSemanaInvalidosError(),
        );
      }
    });

    it('un cliente nuevo guarda sus dias por semana, o null si no los indica', () => {
      const base = {
        nombre: 'Ana',
        apellido: 'Lopez',
        dni: '35123456',
        email: Email.crear('ana@mail.com'),
        passwordHash: 'hash',
      };
      expect(
        Usuario.nuevo({ ...base, diasPorSemana: DiasPorSemana.crear(5) })
          .diasPorSemana?.valor,
      ).toBe(5);
      expect(Usuario.nuevo(base).diasPorSemana).toBeNull();
    });
  });

  describe('Rol Value Object', () => {
    it('crea rol CLIENTE por defecto o fabrica', () => {
      const rol = Rol.cliente();
      expect(rol.valor).toBe(UserRole.CLIENTE);
      expect(rol.esCliente()).toBe(true);
      expect(rol.esEntrenador()).toBe(false);
    });

    it('crea rol ENTRENADOR', () => {
      const rol = Rol.entrenador();
      expect(rol.valor).toBe(UserRole.ENTRENADOR);
      expect(rol.esEntrenador()).toBe(true);
      expect(rol.esCliente()).toBe(false);
    });

    it('falla ante un rol inexistente', () => {
      expect(() => Rol.crear('SUPERADMIN')).toThrow(ReglaDeNegocioError);
    });
  });

  describe('EstadoUsuario Value Object', () => {
    it('soporta creado, activo y baja', () => {
      expect(EstadoUsuario.creado().valor).toBe(UserStatus.CREADO);
      expect(EstadoUsuario.activo().valor).toBe(UserStatus.ACTIVO);
      expect(EstadoUsuario.baja().valor).toBe(UserStatus.BAJA);
    });

    it('normaliza mayusculas y espacios al crear', () => {
      const estado = EstadoUsuario.crear('  ACTIVO ');
      expect(estado.esActivo()).toBe(true);
    });

    it('falla ante un estado no reconocido', () => {
      expect(() => EstadoUsuario.crear('baneado')).toThrow(ReglaDeNegocioError);
    });
  });

  describe('Entidad Usuario', () => {
    const crearUsuarioPrueba = () =>
      Usuario.nuevo({
        nombre: 'Carlos',
        apellido: 'Gomez',
        dni: '35123456',
        email: Email.crear('carlos@gym.com'),
        passwordHash: 'hash-secreto-123',
      });

    it('se crea por defecto como CLIENTE y CREADO', () => {
      const usuario = crearUsuarioPrueba();
      expect(usuario.nombre).toBe('Carlos');
      expect(usuario.apellido).toBe('Gomez');
      expect(usuario.email.valor).toBe('carlos@gym.com');
      expect(usuario.rol.esCliente()).toBe(true);
      expect(usuario.estado.esCreado()).toBe(true);
      expect(usuario.planEntrenamientoId).toBeNull();
    });

    it('permite activar al usuario', () => {
      const usuario = crearUsuarioPrueba();
      usuario.activar();
      expect(usuario.estado.esActivo()).toBe(true);
    });

    describe('ciclo de estado del cliente (CREADO -> ACTIVO -> BAJA)', () => {
      const crearActivo = () => {
        const usuario = crearUsuarioPrueba();
        usuario.activar();
        return usuario;
      };

      it('da de baja a un cliente activo (R8)', () => {
        const usuario = crearActivo();
        usuario.darDeBaja();
        expect(usuario.estado.esBaja()).toBe(true);
      });

      it('reactiva a un cliente dado de baja', () => {
        const usuario = crearActivo();
        usuario.darDeBaja();
        usuario.reactivar();
        expect(usuario.estado.esActivo()).toBe(true);
      });

      it('no activa dos veces al mismo cliente', () => {
        const usuario = crearActivo();
        expect(() => usuario.activar()).toThrow(
          TransicionDeEstadoInvalidaError,
        );
      });

      it('no da de baja a un cliente que todavia no fue activado', () => {
        const usuario = crearUsuarioPrueba();
        expect(() => usuario.darDeBaja()).toThrow(
          TransicionDeEstadoInvalidaError,
        );
        expect(usuario.estado.esCreado()).toBe(true);
      });

      it('no reactiva a un cliente que no esta dado de baja', () => {
        const usuario = crearActivo();
        expect(() => usuario.reactivar()).toThrow(
          TransicionDeEstadoInvalidaError,
        );
      });

      it('cambiarEstado traduce el estado pedido al comando correcto', () => {
        const usuario = crearUsuarioPrueba();
        usuario.cambiarEstado(EstadoUsuario.activo());
        expect(usuario.estado.esActivo()).toBe(true);
        usuario.cambiarEstado(EstadoUsuario.baja());
        expect(usuario.estado.esBaja()).toBe(true);
        usuario.cambiarEstado(EstadoUsuario.activo());
        expect(usuario.estado.esActivo()).toBe(true);
      });

      it('cambiarEstado no permite volver a CREADO', () => {
        const usuario = crearActivo();
        expect(() => usuario.cambiarEstado(EstadoUsuario.creado())).toThrow(
          TransicionDeEstadoInvalidaError,
        );
      });

      it('un entrenador no tiene ciclo de estado', () => {
        const entrenador = Usuario.reconstituir({
          id: 1,
          nombre: 'Entrenador',
          apellido: 'Gym',
          dni: '30111222',
          email: Email.crear('entrenador@gym.com'),
          passwordHash: 'x',
          rol: Rol.entrenador(),
          estado: EstadoUsuario.activo(),
          planEntrenamientoId: null,
          diasPorSemana: null,
        });
        expect(() => entrenador.darDeBaja()).toThrow(
          SoloClientesCambianDeEstadoError,
        );
      });
    });

    it('permite asignar y desasignar plan de entrenamiento', () => {
      const usuario = crearUsuarioPrueba();
      usuario.activar();
      usuario.asignarPlan(10);
      expect(usuario.planEntrenamientoId).toBe(10);

      usuario.desasignarPlan();
      expect(usuario.planEntrenamientoId).toBeNull();
    });

    it('reconstituye un usuario con id existente', () => {
      const usuario = Usuario.reconstituir({
        id: 42,
        nombre: 'Maria',
        apellido: 'Perez',
        dni: '40987654',
        email: Email.crear('maria@gym.com'),
        passwordHash: 'hash456',
        rol: Rol.entrenador(),
        estado: EstadoUsuario.activo(),
        planEntrenamientoId: 5,
        diasPorSemana: DiasPorSemana.crear(3),
      });

      expect(usuario.id).toBe(42);
      expect(usuario.rol.esEntrenador()).toBe(true);
      expect(usuario.estado.esActivo()).toBe(true);
      expect(usuario.planEntrenamientoId).toBe(5);
    });
  });

  describe('HU-004: Invariantes de dominio del cliente en estado CREADO', () => {
    it('impide asignar un plan de entrenamiento mientras el cliente permanece en estado CREADO', () => {
      const clienteCreado = Usuario.nuevo({
        nombre: 'Tomas',
        apellido: 'Ferreyra',
        dni: '38123456',
        email: Email.crear('tomas@mail.com'),
        passwordHash: '$2b$10$hash',
      });

      expect(() => clienteCreado.asignarPlan(10)).toThrow(ReglaDeNegocioError);
      expect(clienteCreado.planEntrenamientoId).toBeNull();
    });

    it('rechaza un email con intento de SQL Injection en el Value Object Email', () => {
      expect(() =>
        Email.crear("test@mail.com'; DROP TABLE clientes;--"),
      ).toThrow(ReglaDeNegocioError);
    });
  });

  describe('HU-005: Registrar entrenador (invariantes de dominio)', () => {
    it('soporta el rol ENTRENADOR en el Value Object Rol', () => {
      const rolEntrenador = Rol.crear('ENTRENADOR');
      expect(rolEntrenador.valor).toBe('ENTRENADOR');
      expect(rolEntrenador.esEntrenador()).toBe(true);
    });

    it('nuevoEntrenador crea un entrenador con rol ENTRENADOR directamente ACTIVO, con DNI y sin plan ni dias por semana', () => {
      const entrenador = Usuario.nuevoEntrenador({
        nombre: 'Martin',
        apellido: 'Suarez',
        dni: '34567890',
        email: Email.crear('martin@mail.com'),
        passwordHash: '$2b$10$hash',
      });

      expect(entrenador.rol.valor).toBe(UserRole.ENTRENADOR);
      expect(entrenador.estado.esActivo()).toBe(true);
      expect(entrenador.dni).toBe('34567890');
      expect(entrenador.planEntrenamientoId).toBeNull();
      expect(entrenador.diasPorSemana).toBeNull();
    });
  });
});
