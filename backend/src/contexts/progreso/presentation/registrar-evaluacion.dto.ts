import { IsNumber, IsOptional, IsString, MaxLength } from 'class-validator';

// DTO de entrada para POST /clientes/:clienteId/evaluaciones (CU11).
// Las reglas de dominio (> 0, maximo 1 decimal, trim de notas) viven en los VOs y entidad.
export class RegistrarEvaluacionDto {
  @IsNumber()
  peso_corporal_kg!: number;

  @IsOptional()
  @IsNumber()
  cintura_cm?: number | null;

  @IsOptional()
  @IsNumber()
  masa_magra_kg?: number | null;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notas?: string | null;
}
