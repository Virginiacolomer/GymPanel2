import { Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class RegistrarEjercicioDto {
  @IsString({ message: 'El nombre del ejercicio debe ser texto.' })
  @IsNotEmpty({ message: 'El nombre del ejercicio es obligatorio.' })
  @MaxLength(120, {
    message: 'El nombre del ejercicio no puede superar los 120 caracteres.',
  })
  nombre!: string;

  @IsOptional()
  @IsString({ message: 'La descripcion del ejercicio debe ser texto.' })
  @MaxLength(1000, {
    message: 'La descripcion no puede superar los 1000 caracteres.',
  })
  descripcion?: string;

  @Type(() => Number)
  @IsInt({ message: 'El grupo muscular debe ser numerico.' })
  @Min(1, { message: 'El grupo muscular debe ser mayor a 0.' })
  grupo_muscular_id!: number;
}
