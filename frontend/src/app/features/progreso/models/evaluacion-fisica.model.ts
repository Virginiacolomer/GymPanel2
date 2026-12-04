export const MENSAJE_EVOLUCION_OPCIONAL =
  'El registro de medidas es opcional; podés cargar tu peso cuando quieras para ver tu evolución gráfica.';

export interface EvaluacionFisicaResponse {
  id: number;
  cliente_id: number;
  fecha: string;
  peso_corporal_kg: number;
  cintura_cm: number | null;
  masa_magra_kg: number | null;
  notas: string | null;
}

export interface ResumenEvolucionResponse {
  total_registros: number;
  peso_actual_kg: number | null;
  delta_peso_desde_inicio_kg: number | null;
  delta_peso_ultimo_cambio_kg: number | null;
  cintura_actual_cm: number | null;
  delta_cintura_desde_inicio_cm: number | null;
  masa_magra_actual_kg: number | null;
  delta_masa_magra_desde_inicio_kg: number | null;
}

export interface EvolucionFisicaResponse {
  evaluaciones: EvaluacionFisicaResponse[];
  resumen_evolucion: ResumenEvolucionResponse;
}

export interface RegistrarEvaluacionRequest {
  peso_corporal_kg: number;
  cintura_cm?: number | null;
  masa_magra_kg?: number | null;
  notas?: string | null;
}
