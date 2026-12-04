import { IsEnum, IsOptional } from 'class-validator';
import { UserStatus } from '../../domain/value-objects/estado-usuario.vo';

export class ListarClientesQueryDto {
  @IsOptional()
  @IsEnum(UserStatus, {
    message: 'El estado debe ser creado, activo o baja.',
  })
  estado?: UserStatus;
}
