import {
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';
import {
  MENSAJE_APELLIDO_INVALIDO,
  MENSAJE_NOMBRE_INVALIDO,
  PATRON_NOMBRE_PERSONA,
} from '../../domain/value-objects/nombre-persona.vo';
import {
  MENSAJE_DNI_INVALIDO,
  PATRON_DNI,
} from '../../domain/value-objects/dni.vo';

export class CreateUserDto {
  @IsNotEmpty({ message: 'El correo electronico es obligatorio.' })
  @IsEmail({}, { message: 'Ingresa un correo electronico valido.' })
  email: string;

  @IsNotEmpty({ message: 'El nombre es obligatorio.' })
  @IsString({ message: 'El nombre debe ser un texto valido.' })
  @Matches(PATRON_NOMBRE_PERSONA, { message: MENSAJE_NOMBRE_INVALIDO })
  nombre: string;

  @IsNotEmpty({ message: 'El apellido es obligatorio.' })
  @IsString({ message: 'El apellido debe ser un texto valido.' })
  @Matches(PATRON_NOMBRE_PERSONA, { message: MENSAJE_APELLIDO_INVALIDO })
  apellido: string;

  @IsNotEmpty({ message: 'El dni es obligatorio.' })
  @IsString({ message: MENSAJE_DNI_INVALIDO })
  @Matches(PATRON_DNI, { message: MENSAJE_DNI_INVALIDO })
  dni: string;

  @IsNotEmpty({ message: 'La contrasena es obligatoria.' })
  @MinLength(6, { message: 'La contrasena debe tener al menos 6 caracteres.' })
  password: string;

  // CU4 / R5 / E4 (contrato del Paso 11: dias_semana).
  @IsOptional()
  @IsIn([3, 5], { message: 'Los dias por semana deben ser 3 o 5.' })
  dias_semana?: number;
}
