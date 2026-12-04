import { EmailYaRegistradoError } from './errores-usuario';
import { Usuario } from './usuario';
import { UsuarioRepository } from './usuario.repository';
import { Email } from './value-objects/email.vo';
import { EstadoUsuario } from './value-objects/estado-usuario.vo';
import { Rol } from './value-objects/rol.vo';
import { VerificadorEmailDisponible } from './verificador-email-disponible';

describe('VerificadorEmailDisponible', () => {
  const crearRepo = (existente: Usuario | null): UsuarioRepository =>
    ({
      buscarPorEmail: jest.fn().mockResolvedValue(existente),
    }) as unknown as UsuarioRepository;

  it('permite continuar cuando el email no esta registrado', async () => {
    const verificador = new VerificadorEmailDisponible(crearRepo(null));
    await expect(
      verificador.asegurarDisponible(Email.crear('libre@mail.com')),
    ).resolves.toBeUndefined();
  });

  it('lanza EmailYaRegistradoError cuando ya existe un usuario con ese email', async () => {
    const existente = Usuario.reconstituir({
      id: 1,
      nombre: 'Sofia',
      apellido: 'Gomez',
      dni: '36111225',
      email: Email.crear('sofia@mail.com'),
      passwordHash: '$2b$10$hash',
      rol: Rol.cliente(),
      estado: EstadoUsuario.activo(),
      planEntrenamientoId: null,
      diasPorSemana: null,
    });
    const verificador = new VerificadorEmailDisponible(crearRepo(existente));

    await expect(
      verificador.asegurarDisponible(Email.crear('SOFIA@mail.com')),
    ).rejects.toBeInstanceOf(EmailYaRegistradoError);
  });
});
