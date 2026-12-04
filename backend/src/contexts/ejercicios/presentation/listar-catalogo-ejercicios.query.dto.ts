import { IsOptional, IsString, MaxLength } from 'class-validator';

export class ListarCatalogoEjerciciosQueryDto {
  @IsOptional()
  @IsString({ message: 'El filtro nombre debe ser texto.' })
  @MaxLength(120, {
    message: 'El filtro nombre no puede superar los 120 caracteres.',
  })
  nombre?: string;
}
