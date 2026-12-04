import { EmailYaRegistradoError } from './errores-usuario';
import { UsuarioRepository } from './usuario.repository';
import { Email } from './value-objects/email.vo';

// Restriccion de unicidad de email (E17): compartida por el registro de
// clientes (HU-004) y el alta de entrenadores (HU-005). Vive en el dominio
// porque consulta a otras entidades a traves del puerto del repositorio.
export class VerificadorEmailDisponible {
  constructor(private readonly usuarioRepository: UsuarioRepository) {}

  async asegurarDisponible(email: Email): Promise<void> {
    const existente = await this.usuarioRepository.buscarPorEmail(email);
    if (existente) {
      throw new EmailYaRegistradoError();
    }
  }
}
