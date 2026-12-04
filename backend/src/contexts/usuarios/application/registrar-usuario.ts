import { Inject, Injectable } from '@nestjs/common';
import {
  HASHER_CONTRASENAS,
  HasherContrasenas,
} from '../../../shared/domain/hasher-contrasenas';
import { Email } from '../domain/value-objects/email.vo';
import { NombrePersona } from '../domain/value-objects/nombre-persona.vo';
import { Dni } from '../domain/value-objects/dni.vo';
import { Usuario } from '../domain/usuario';
import { DiasPorSemana } from '../domain/value-objects/dias-por-semana.vo';
import {
  USUARIO_REPOSITORY,
  UsuarioRepository,
} from '../domain/usuario.repository';
import { VerificadorEmailDisponible } from '../domain/verificador-email-disponible';
import {
  mapearAUsuarioRespuesta,
  UsuarioRespuesta,
} from './dtos/usuario-respuesta';

export interface RegistrarUsuarioComando {
  nombre: string;
  apellido: string;
  dni: string;
  email: string;
  password: string;
  // CU4 / R5. Opcional hasta que el formulario de registro lo envie (DT-16).
  diasPorSemana?: number;
}

@Injectable()
export class RegistrarUsuario {
  constructor(
    @Inject(USUARIO_REPOSITORY)
    private readonly usuarioRepository: UsuarioRepository,
    @Inject(HASHER_CONTRASENAS)
    private readonly hasher: HasherContrasenas,
    private readonly verificadorEmail: VerificadorEmailDisponible,
  ) {}

  async ejecutar(comando: RegistrarUsuarioComando): Promise<UsuarioRespuesta> {
    const emailVO = Email.crear(comando.email);
    const nombreVO = NombrePersona.crear(comando.nombre, 'nombre');
    const apellidoVO = NombrePersona.crear(comando.apellido, 'apellido');
    const dniVO = Dni.crear(comando.dni);
    const diasPorSemana =
      comando.diasPorSemana === undefined
        ? null
        : DiasPorSemana.crear(comando.diasPorSemana);

    await this.verificadorEmail.asegurarDisponible(emailVO);

    const hashedPassword = await this.hasher.hashear(comando.password);

    const nuevoUsuario = Usuario.nuevo({
      nombre: nombreVO.valor,
      apellido: apellidoVO.valor,
      dni: dniVO.valor,
      email: emailVO,
      passwordHash: hashedPassword,
      diasPorSemana,
    });

    const guardado = await this.usuarioRepository.guardar(nuevoUsuario);
    return mapearAUsuarioRespuesta(guardado);
  }
}
