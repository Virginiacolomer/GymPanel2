import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

// Contrato de POST /planes (CU6, Paso 11): campos en snake_case. Aca se valida
// la forma; las reglas de negocio (R6, prescripcion, dias consecutivos) las
// vuelve a validar el dominio.
export class EjercicioPlanificadoDto {
  @IsInt({ message: 'El ejercicio_id debe ser un numero entero.' })
  @Min(1, { message: 'El ejercicio_id debe ser mayor a 0.' })
  ejercicio_id: number;

  @IsInt({ message: 'Las series deben ser un numero entero.' })
  @Min(1, { message: 'Las series deben ser al menos 1.' })
  series: number;

  @IsInt({ message: 'Las repeticiones deben ser un numero entero.' })
  @Min(1, { message: 'Las repeticiones deben ser al menos 1.' })
  repeticiones: number;

  @IsOptional()
  @IsNumber({}, { message: 'La carga_kg debe ser numerica.' })
  @Min(0, { message: 'La carga_kg no puede ser negativa.' })
  carga_kg?: number | null;
}

export class DiaPlanDto {
  @IsInt({ message: 'El numero_dia debe ser un numero entero.' })
  @Min(1, { message: 'El numero_dia debe ser al menos 1.' })
  @Max(7, { message: 'El numero_dia no puede ser mayor a 7.' })
  numero_dia: number;

  @IsArray({ message: 'Los ejercicios del dia deben enviarse como arreglo.' })
  @ArrayMinSize(1, {
    message: 'Cada dia debe tener al menos un ejercicio planificado.',
  })
  @ValidateNested({ each: true })
  @Type(() => EjercicioPlanificadoDto)
  ejercicios: EjercicioPlanificadoDto[];
}

export class CrearPlanDto {
  @IsInt({ message: 'El cliente_id debe ser un numero entero.' })
  @Min(1, { message: 'El cliente_id debe ser mayor a 0.' })
  cliente_id: number;

  @IsString({ message: 'El nombre del plan debe ser texto.' })
  @IsNotEmpty({ message: 'El nombre del plan es obligatorio.' })
  @MaxLength(120, {
    message: 'El nombre del plan no puede superar los 120 caracteres.',
  })
  nombre: string;

  @IsOptional()
  @IsString({ message: 'La descripcion debe ser texto.' })
  @MaxLength(500, {
    message: 'La descripcion no puede superar los 500 caracteres.',
  })
  descripcion?: string;

  @IsArray({ message: 'Los dias deben enviarse como arreglo.' })
  @ArrayMinSize(1, { message: 'El plan debe tener al menos un dia.' })
  @ArrayMaxSize(7, { message: 'El plan no puede tener mas de 7 dias.' })
  @ValidateNested({ each: true })
  @Type(() => DiaPlanDto)
  dias: DiaPlanDto[];
}
