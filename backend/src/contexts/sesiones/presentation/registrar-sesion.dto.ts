import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsInt,
  IsNumber,
  IsOptional,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

// Contrato de POST /sesiones (CU8, HU-008): campos en snake_case. Aca se
// valida la forma; las reglas de negocio (plan vigente, dia valido, ejercicios
// del dia sin duplicados, cargas y cantidades) se validan en el dominio.
export class EjercicioRealizadoDto {
  @IsInt({ message: 'El ejercicio_id debe ser un número entero.' })
  @Min(1, { message: 'El ejercicio_id debe ser mayor a 0.' })
  ejercicio_id!: number;

  @IsInt({ message: 'Las series deben ser un número entero.' })
  @Min(1, { message: 'Las series deben ser al menos 1.' })
  series!: number;

  @IsInt({ message: 'Las repeticiones deben ser un número entero.' })
  @Min(1, { message: 'Las repeticiones deben ser al menos 1.' })
  repeticiones!: number;

  @IsOptional()
  @IsNumber({}, { message: 'La carga_kg debe ser numérica.' })
  @Min(0, { message: 'La carga_kg no puede ser negativa.' })
  @Max(9999.99, { message: 'La carga_kg supera el máximo permitido.' })
  carga_kg?: number | null;
}

export class RegistrarSesionDto {
  // Opcional: si el cliente lo envia, debe coincidir con el usuario del token
  // JWT (CA-008.4); si difiere, el caso de uso responde 403.
  @IsOptional()
  @IsInt({ message: 'El cliente_id debe ser un número entero.' })
  @Min(1, { message: 'El cliente_id debe ser mayor a 0.' })
  cliente_id?: number;

  @IsInt({ message: 'El dia_plan debe ser un número entero.' })
  @Min(1, { message: 'El dia_plan debe ser al menos 1.' })
  @Max(7, { message: 'El dia_plan no puede ser mayor a 7.' })
  dia_plan!: number;

  @IsArray({ message: 'Los ejercicios deben enviarse como arreglo.' })
  @ArrayMinSize(1, {
    message: 'La sesión debe incluir al menos un ejercicio realizado.',
  })
  @ValidateNested({ each: true })
  @Type(() => EjercicioRealizadoDto)
  ejercicios!: EjercicioRealizadoDto[];
}
