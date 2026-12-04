import { Inject, Injectable } from '@nestjs/common';
import {
  HASHER_CONTRASENAS,
  HasherContrasenas,
} from '../../../shared/domain/hasher-contrasenas';
import { Email } from '../domain/value-objects/email.vo';
import { NombrePersona } from '../domain/value-objects/nombre-persona.vo';
import { Dni } from '../domain/value-objects/dni.vo';
import { Usuario } from '../domain/usuario';
import {
  USUARIO_REPOSITORY,
  UsuarioRepository,
} from '../domain/usuario.repository';
import { VerificadorEmailDisponible } from '../domain/verificador-email-disponible';
import {
  mapearAUsuarioRespuesta,
  UsuarioRespuesta,
} from './dtos/usuario-respuesta';

export interface RegistrarEntrenadorComando {
  nombre: string;
  apellido: string;
  dni: string;
  email: string;
  password: string;
}

// CU5 / HU-005: alta de un nuevo entrenador por parte de un entrenador
// autenticado. Nace directamente en estado ACTIVO y con rol ENTRENADOR.
@Injectable()
export class RegistrarEntrenador {
  constructor(
    @Inject(USUARIO_REPOSITORY)
    private readonly usuarioRepository: UsuarioRepository,
    @Inject(HASHER_CONTRASENAS)
    private readonly hasher: HasherContrasenas,
    private readonly verificadorEmail: VerificadorEmailDisponible,
  ) {}

  async ejecutar(
    comando: RegistrarEntrenadorComando,
  ): Promise<UsuarioRespuesta> {
    const emailVO = Email.crear(comando.email);
    const nombreVO = NombrePersona.crear(comando.nombre, 'nombre');
    const apellidoVO = NombrePersona.crear(comando.apellido, 'apellido');
    const dniVO = Dni.crear(comando.dni);

    await this.verificadorEmail.asegurarDisponible(emailVO);

    const hashedPassword = await this.hasher.hashear(comando.password);

    const entrenador = Usuario.nuevoEntrenador({
      nombre: nombreVO.valor,
      apellido: apellidoVO.valor,
      dni: dniVO.valor,
      email: emailVO,
      passwordHash: hashedPassword,
    });

    const guardado = await this.usuarioRepository.guardar(entrenador);
    return mapearAUsuarioRespuesta(guardado);
  }
}
