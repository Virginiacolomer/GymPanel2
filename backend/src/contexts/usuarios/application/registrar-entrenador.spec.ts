import { HasherContrasenas } from '../../../shared/domain/hasher-contrasenas';
import { ReglaDeNegocioError } from '../../../shared/domain/domain-error';
import { EmailYaRegistradoError } from '../domain/errores-usuario';
import { Usuario } from '../domain/usuario';
import { UsuarioRepository } from '../domain/usuario.repository';
import { VerificadorEmailDisponible } from '../domain/verificador-email-disponible';
import { Email } from '../domain/value-objects/email.vo';
import {
  EstadoUsuario,
  UserStatus,
} from '../domain/value-objects/estado-usuario.vo';
import { Rol, UserRole } from '../domain/value-objects/rol.vo';
import {
  RegistrarEntrenador,
  RegistrarEntrenadorComando,
} from './registrar-entrenador';

class RepoEntrenadoresEnMemoria implements UsuarioRepository {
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
    return Promise.resolve([]);
  }

  buscarClientesActivos(): Promise<Usuario[]> {
    return Promise.resolve([]);
  }

  buscarTodos(): Promise<Usuario[]> {
    return Promise.resolve([...this.usuarios]);
  }

  buscarClientes(): Promise<Usuario[]> {
    return Promise.resolve([]);
  }

  eliminar(): Promise<boolean> {
    return Promise.resolve(false);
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

describe('HU-005: RegistrarEntrenador (caso de uso)', () => {
  const crearCasoDeUso = (
    repo = new RepoEntrenadoresEnMemoria(),
    hasher = new HasherFalso(),
  ) => ({
    repo,
    hasher,
    casoDeUso: new RegistrarEntrenador(
      repo,
      hasher,
      new VerificadorEmailDisponible(repo),
    ),
  });

  const comandoValido = (
    overrides: Partial<RegistrarEntrenadorComando> = {},
  ): RegistrarEntrenadorComando => ({
    nombre: 'Lucia',
    apellido: 'Mendez',
    dni: '37654321',
    email: 'lucia@mail.com',
    password: 'Password123',
    ...overrides,
  });

  it('CA-005.1 / CA-005.6: crea el entrenador ENTRENADOR directamente ACTIVO, hashea clave y no la expone', async () => {
    const { repo, hasher, casoDeUso } = crearCasoDeUso();

    const respuesta = await casoDeUso.ejecutar(
      comandoValido({ email: '  Lucia@Mail.COM  ' }),
    );

    expect(respuesta).toEqual({
      id: 1,
      nombre: 'Lucia',
      apellido: 'Mendez',
      dni: '37654321',
      email: 'lucia@mail.com',
      role: UserRole.ENTRENADOR,
      estado: UserStatus.ACTIVO,
      planEntrenamientoId: null,
    });
    expect(respuesta).not.toHaveProperty('password');
    expect(respuesta).not.toHaveProperty('passwordHash');
    expect(respuesta).not.toHaveProperty('password_hash');

    expect(hasher.llamadasHashear).toBe(1);
    const guardado = await repo.buscarPorId(respuesta.id);
    expect(guardado?.passwordHash).toBe('$2b$10$hash:Password123');
    expect(guardado?.diasPorSemana).toBeNull();
  });

  it('CA-005.4: rechaza email duplicado sin hashear ni guardar', async () => {
    const existente = Usuario.reconstituir({
      id: 9,
      nombre: 'Sofia',
      apellido: 'Lopez',
      dni: '30111222',
      email: Email.crear('sofia@mail.com'),
      passwordHash: '$2b$10$hash:x',
      rol: Rol.cliente(),
      estado: EstadoUsuario.activo(),
      planEntrenamientoId: null,
      diasPorSemana: null,
    });
    const { repo, hasher, casoDeUso } = crearCasoDeUso(
      new RepoEntrenadoresEnMemoria([existente]),
    );

    await expect(
      casoDeUso.ejecutar(comandoValido({ email: 'SOFIA@mail.com' })),
    ).rejects.toBeInstanceOf(EmailYaRegistradoError);

    expect(hasher.llamadasHashear).toBe(0);
    expect(repo.llamadasGuardar).toBe(0);
  });

  it('CA-005.5 / CA-005.7: rechaza nombre, apellido, DNI o email invalidos sin hashear ni guardar', async () => {
    const { repo, hasher, casoDeUso } = crearCasoDeUso();

    await expect(
      casoDeUso.ejecutar(
        comandoValido({ nombre: "<script>alert('x')</script>" }),
      ),
    ).rejects.toBeInstanceOf(ReglaDeNegocioError);
    await expect(
      casoDeUso.ejecutar(comandoValido({ dni: '123' })),
    ).rejects.toBeInstanceOf(ReglaDeNegocioError);
    await expect(
      casoDeUso.ejecutar(comandoValido({ email: 'invalido' })),
    ).rejects.toBeInstanceOf(ReglaDeNegocioError);

    expect(hasher.llamadasHashear).toBe(0);
    expect(repo.llamadasGuardar).toBe(0);
  });
});
