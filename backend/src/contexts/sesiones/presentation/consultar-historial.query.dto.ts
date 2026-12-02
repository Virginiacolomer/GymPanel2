import { IsOptional, IsString } from 'class-validator';

// Query params opcionales de GET /clientes/:clienteId/sesiones (CU9).
// La validacion de negocio (formato ISO y desde <= hasta) vive en RangoFechas.
export class ConsultarHistorialQueryDto {
  @IsOptional()
  @IsString()
  desde?: string;

  @IsOptional()
  @IsString()
  hasta?: string;
}
