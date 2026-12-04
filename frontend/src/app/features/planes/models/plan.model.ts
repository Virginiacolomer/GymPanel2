export interface CreatePlanEntrenamientoRequest {
  nombre: string;
  descripcion?: string;
  cantidadDias: number;
  ejercicios: Array<number[] | null>;
  repeticiones: Array<string[] | null>;
  descripcionesDias?: Array<string | null>;
}

// Contrato CU6 (POST /planes) en snake_case (Paso 11 y HU-006).
export interface EjercicioPlanificadoRequest {
  ejercicio_id: number;
  series: number;
  repeticiones: number;
  carga_kg?: number | null;
}

export interface DiaPlanRequest {
  numero_dia: number;
  ejercicios: EjercicioPlanificadoRequest[];
}

export interface CrearYAsignarPlanRequest {
  cliente_id: number;
  nombre: string;
  descripcion?: string;
  dias: DiaPlanRequest[];
}

export interface EjercicioPlanificadoResponse {
  ejercicio_id: number;
  series: number | null;
  repeticiones: number | null;
  carga_kg: number | null;
}

export interface DiaPlanResponse {
  numero_dia: number;
  ejercicios: EjercicioPlanificadoResponse[];
}

export interface PlanCreadoYAsignadoResponse {
  id: number;
  cliente_id: number;
  nombre: string;
  descripcion: string | null;
  estado: 'VIGENTE';
  dias: DiaPlanResponse[];
}

export interface PlanEntrenamientoResponse {
  id: number;
  nombre: string;
  descripcion?: string | null;
  descripcionesDias?: Array<string | null>;
  descripciones_dias?: Array<string | null>;
  tipo?: 'predeterminado' | 'editado';
  cantidadDias: number;
  ejercicios: Array<number[] | null>;
  repeticiones: Array<string[] | null>;
  ejerciciosVisibles: number[][];
  repeticionesVisibles: string[][];
}

export interface UserPlanResponse {
  userId?: number;
  planEntrenamientoId?: number | null;
  plan: PlanEntrenamientoResponse | null;
}

export interface UserEditedPlanResponse {
  id: number;
  tipo: 'editado';
  message: string;
}

export interface PlanExerciseRow {
  exercise: string;
  workload: string;
  descripcion?: string | null;
  imagenUrl?: string | null;
}

export interface PlanDayConfig {
  label: string;
  expanded: boolean;
  description?: string | null;
  rows: PlanExerciseRow[];
}

// Extrae literalmente el mensaje de error devuelto por el backend,
// soportando tanto { error: "..." } (Paso 11) como { message: "..." | string[] } (NestJS).
export function extraerMensajeErrorBackend(error: unknown, fallback: string): string {
  const err = error as {
    name?: string;
    status?: number;
    error?: {
      error?: unknown;
      message?: unknown;
    } | string | null;
  } | null;

  if (err?.name === 'TimeoutError') {
    return 'La solicitud tardó demasiado. Intentá nuevamente.';
  }

  const cuerpo = err?.error;
  if (typeof cuerpo === 'string' && cuerpo.trim().length > 0) {
    return cuerpo.trim();
  }

  if (cuerpo && typeof cuerpo === 'object') {
    const msg = cuerpo.message;
    if (Array.isArray(msg)) {
      const texto = msg
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        .join(' ');
      if (texto) {
        return texto;
      }
    }
    if (typeof msg === 'string' && msg.trim().length > 0) {
      return msg.trim();
    }
    if (typeof cuerpo.error === 'string' && cuerpo.error.trim().length > 0) {
      return cuerpo.error.trim();
    }
  }

  return fallback;
}
