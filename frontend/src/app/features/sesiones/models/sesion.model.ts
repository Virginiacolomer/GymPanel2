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

// Modelos de lectura para CU9 (HU-009: Historial de sesiones).
export interface EjercicioHistorialResponse {
  ejercicio_id: number;
  nombre: string;
  series: number;
  repeticiones: number;
  carga_kg: number | null;
}

export interface SesionHistorialResponse {
  id: number;
  cliente_id: number;
  plan_id: number;
  dia_plan: number;
  fecha: string;
  ejercicios: EjercicioHistorialResponse[];
}

export interface FiltroHistorialSesiones {
  desde?: string;
  hasta?: string;
}
