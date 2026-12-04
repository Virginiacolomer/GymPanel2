import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import { UserStatus } from '../domain/value-objects/estado-usuario.vo';
import {
  ClienteParaPlan,
  UsuarioConCredenciales,
  UsuariosQuery,
} from '../application/puertos/usuarios.query';

@Injectable()
export class TypeOrmUsuariosQuery implements UsuariosQuery {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async buscarPorEmail(email: string): Promise<UsuarioConCredenciales | null> {
    const user = await this.userRepository.findOne({ where: { email } });
    if (!user) {
      return null;
    }

    return {
      id: user.id,
      nombre: user.nombre,
      apellido: user.apellido,
      dni: user.dni,
      email: user.email,
      role: user.role,
      estado: user.estado,
      planEntrenamientoId: user.planEntrenamientoId,
      passwordHash: user.password_hash,
    };
  }

  async buscarEstadoPorId(id: number): Promise<UserStatus | null> {
    const user = await this.userRepository.findOne({
      where: { id },
      select: { id: true, estado: true },
    });
    return user ? user.estado : null;
  }

  async buscarClienteParaPlan(id: number): Promise<ClienteParaPlan | null> {
    const user = await this.userRepository.findOne({
      where: { id },
      select: { id: true, estado: true, diasSemana: true },
    });
    return user
      ? { estado: user.estado, diasPorSemana: user.diasSemana ?? null }
      : null;
  }
}
