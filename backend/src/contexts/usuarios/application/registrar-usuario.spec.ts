import { HasherContrasenas } from '../../../shared/domain/hasher-contrasenas';
import { ReglaDeNegocioError } from '../../../shared/domain/domain-error';
import { EmailYaRegistradoError } from '../domain/errores-usuario';
import { Usuario } from '../domain/usuario';
import { UsuarioRepository } from '../domain/usuario.repository';
import { Email } from '../domain/value-objects/email.vo';
import {
  EstadoUsuario,
  UserStatus,
} from '../domain/value-objects/estado-usuario.vo';
import { Rol, UserRole } from '../domain/value-objects/rol.vo';
import { RegistrarUsuario, RegistrarUsuarioComando } from './registrar-usuario';

class UsuarioRepositoryEnMemoria implements UsuarioRepository {
  private readonly usuarios: Usuario[] = [];
  private secuenciaId = 1;
  llamadasGuardar = 0;

  constructor(iniciales: Usuario[] = []) {
    this.usuarios.push(...iniciales);
  }

  guardar(usuario: Usuario): Promise<Usuario> {
    this.llamadasGuardar += 1;
    const persistido = Usuario.reconstituir({
      id: usuario.id || this.secuenciaId++,
      nombre: usuario.nombre,
      apellido: usuario.apellido,
      dni: usuario.dni,
      email: usuario.email,
      passwordHash: usuario.passwordHash,
      rol: usuario.rol,
      estado: usuario.estado,
      planEntrenamientoId: usuario.planEntrenamientoId,
      diasPorSemana: usuario.diasPorSemana,
    });
    this.usuarios.push(persistido);
    return Promise.resolve(persistido);
  }

  buscarPorId(id: number): Promise<Usuario | null> {
    return Promise.resolve(this.usuarios.find((u) => u.id === id) ?? null);
  }

  buscarPorEmail(email: Email): Promise<Usuario | null> {
    return Promise.resolve(
      this.usuarios.find((u) => u.email.valor === email.valor) ?? null,
    );
  }

  buscarPendientes(): Promise<Usuario[]> {
    return Promise.resolve(this.usuarios.filter((u) => u.estado.esCreado()));
  }

  buscarClientesActivos(): Promise<Usuario[]> {
    return Promise.resolve(
      this.usuarios.filter((u) => u.rol.esCliente() && u.estado.esActivo()),
    );
  }

  buscarTodos(): Promise<Usuario[]> {
    return Promise.resolve([...this.usuarios]);
  }

  buscarClientes(estado?: UserStatus): Promise<Usuario[]> {
    return Promise.resolve(
      this.usuarios.filter(
        (u) => u.rol.esCliente() && (!estado || u.estado.valor === estado),
      ),
    );
  }

  eliminar(id: number): Promise<boolean> {
    const idx = this.usuarios.findIndex((u) => u.id === id);
    if (idx === -1) return Promise.resolve(false);
    this.usuarios.splice(idx, 1);
    return Promise.resolve(true);
  }
}

class HasherFalso implements HasherContrasenas {
  llamadasHashear = 0;

  hashear(contrasena: string): Promise<string> {
    this.llamadasHashear += 1;
    return Promise.resolve(`$2b$10$hash:${contrasena}`);
  }

  comparar(contrasena: string, hash: string): Promise<boolean> {
    return Promise.resolve(hash === `$2b$10$hash:${contrasena}`);
  }
}

describe('HU-004: RegistrarUsuario (caso de uso)', () => {
  const comandoValido = (
    overrides: Partial<RegistrarUsuarioComando> = {},
  ): RegistrarUsuarioComando => ({
    nombre: 'Tomas',
    apellido: 'Ferreyra',
    dni: '38123456',
    email: 'tomas@mail.com',
    password: 'Password123',
    ...overrides,
  });

  describe('Escenario 1: Registro exitoso de un nuevo cliente', () => {
    it('crea el cliente en estado CREADO, rol CLIENTE, normaliza email y devuelve datos sin contraseña', async () => {
      const repo = new UsuarioRepositoryEnMemoria();
      const hasher = new HasherFalso();
      const casoDeUso = new RegistrarUsuario(repo, hasher);

      const respuesta = await casoDeUso.ejecutar(
        comandoValido({ email: '  Tomas@Mail.COM  ' }),
      );

      expect(respuesta).toEqual({
        id: 1,
        nombre: 'Tomas',
        apellido: 'Ferreyra',
        dni: '38123456',
        email: 'tomas@mail.com',
        role: UserRole.CLIENTE,
        estado: UserStatus.CREADO,
        planEntrenamientoId: null,
      });
      expect(respuesta).not.toHaveProperty('password');
      expect(respuesta).not.toHaveProperty('passwordHash');
      expect(respuesta).not.toHaveProperty('password_hash');

      const pendientes = await repo.buscarPendientes();
      expect(pendientes).toHaveLength(1);
      expect(pendientes[0].id).toBe(respuesta.id);
    });

    it('almacena la contraseña únicamente como hash y nunca en texto plano', async () => {
      const repo = new UsuarioRepositoryEnMemoria();
      const hasher = new HasherFalso();
      const casoDeUso = new RegistrarUsuario(repo, hasher);

      const respuesta = await casoDeUso.ejecutar(
        comandoValido({ password: 'MiClaveSecreta!' }),
      );

      expect(hasher.llamadasHashear).toBe(1);
      const persistido = await repo.buscarPorId(respuesta.id);
      expect(persistido).not.toBeNull();
      expect(persistido!.passwordHash).not.toBe('MiClaveSecreta!');
      expect(persistido!.passwordHash).toBe('$2b$10$hash:MiClaveSecreta!');
    });
  });

  describe('Escenario 2: Rechazo por email duplicado (E17)', () => {
    it('rechaza con EmailYaRegistradoError sin persistir ni hashear si el email ya existe', async () => {
      const existente = Usuario.reconstituir({
        id: 10,
        nombre: 'Tomas',
        apellido: 'Existente',
        dni: '30000000',
        email: Email.crear('tomas@mail.com'),
        passwordHash: '$2b$10$hash:existente',
        rol: Rol.cliente(),
        estado: EstadoUsuario.creado(),
        planEntrenamientoId: null,
        diasPorSemana: null,
      });
      const repo = new UsuarioRepositoryEnMemoria([existente]);
      const hasher = new HasherFalso();
      const casoDeUso = new RegistrarUsuario(repo, hasher);

      await expect(
        casoDeUso.ejecutar(comandoValido({ email: 'TOMAS@mail.com' })),
      ).rejects.toBeInstanceOf(EmailYaRegistradoError);

      expect(repo.llamadasGuardar).toBe(0);
      expect(hasher.llamadasHashear).toBe(0);
    });
  });

  describe('Escenario 3: Rechazo por datos inválidos', () => {
    it('rechaza si el email es vacío o tiene formato inválido sin guardar', async () => {
      const repo = new UsuarioRepositoryEnMemoria();
      const hasher = new HasherFalso();
      const casoDeUso = new RegistrarUsuario(repo, hasher);

      await expect(
        casoDeUso.ejecutar(comandoValido({ email: '' })),
      ).rejects.toBeInstanceOf(ReglaDeNegocioError);
      await expect(
        casoDeUso.ejecutar(comandoValido({ email: 'correo-invalido' })),
      ).rejects.toBeInstanceOf(ReglaDeNegocioError);

      expect(repo.llamadasGuardar).toBe(0);
    });

    it('rechaza si el DNI no tiene 7 u 8 dígitos sin guardar', async () => {
      const repo = new UsuarioRepositoryEnMemoria();
      const hasher = new HasherFalso();
      const casoDeUso = new RegistrarUsuario(repo, hasher);

      await expect(
        casoDeUso.ejecutar(comandoValido({ dni: '123' })),
      ).rejects.toBeInstanceOf(ReglaDeNegocioError);
      await expect(
        casoDeUso.ejecutar(comandoValido({ dni: '<script>' })),
      ).rejects.toBeInstanceOf(ReglaDeNegocioError);

      expect(repo.llamadasGuardar).toBe(0);
    });
  });

  describe('Escenario 5: Protección contra caracteres no permitidos (SQLi / XSS)', () => {
    it('rechaza con ReglaDeNegocioError caracteres no permitidos en nombre y apellido sin guardar', async () => {
      const repo = new UsuarioRepositoryEnMemoria();
      const hasher = new HasherFalso();
      const casoDeUso = new RegistrarUsuario(repo, hasher);

      await expect(
        casoDeUso.ejecutar(
          comandoValido({
            nombre: "<script>alert('xss')</script>",
            apellido: '<img src=x onerror=alert(1)>',
          }),
        ),
      ).rejects.toBeInstanceOf(ReglaDeNegocioError);

      await expect(
        casoDeUso.ejecutar(
          comandoValido({
            nombre: "' OR 1=1 --",
          }),
        ),
      ).rejects.toBeInstanceOf(ReglaDeNegocioError);

      expect(repo.llamadasGuardar).toBe(0);
    });
  });
});
