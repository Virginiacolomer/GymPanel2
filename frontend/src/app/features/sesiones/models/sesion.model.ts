export interface EjercicioPlanParaSesion {
  ejercicio_id: number;
  nombre: string;
  series: number | null;
  repeticiones: number | null;
  carga_kg: number | null;
}

export interface DiaPlanParaSesion {
  numero_dia: number;
  ejercicios: EjercicioPlanParaSesion[];
}

export interface PlanVigenteParaSesion {
  plan_id: number;
  nombre: string;
  cantidad_dias: number;
  dias: DiaPlanParaSesion[];
}

export interface EjercicioRealizadoRequest {
  ejercicio_id: number;
  series: number;
  repeticiones: number;
  carga_kg: number | null;
}

export interface RegistrarSesionRequest {
  dia_plan: number;
  ejercicios: EjercicioRealizadoRequest[];
}

export interface EjercicioRealizadoResponse {
  ejercicio_id: number;
  series: number;
  repeticiones: number;
  carga_kg: number | null;
}

export interface SesionRegistradaResponse {
  id: number;
  cliente_id: number;
  plan_id: number;
  dia_plan: number;
  fecha: string;
  ejercicios: EjercicioRealizadoResponse[];
}

export interface EjercicioFormularioItem {
  ejercicioId: number;
  nombre: string;
  incluido: boolean;
  prescripcionSeries: number | null;
  prescripcionRepeticiones: number | null;
  prescripcionCargaKg: number | null;
  series: number | null;
  repeticiones: number | null;
  cargaKg: number | null;
}
