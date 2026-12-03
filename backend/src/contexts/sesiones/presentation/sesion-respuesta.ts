import { SesionHistorialConNombres } from '../application/consultar-historial-sesiones';
import { PlanParaSesion } from '../application/consultar-plan-para-sesion';
import { SesionEntrenamiento } from '../domain/sesion-entrenamiento';

// Respuesta de POST /sesiones (CU8, HU-008): snake_case y fecha ISO 8601
// generada en el servidor.
export function aRespuestaDeSesion(sesion: SesionEntrenamiento) {
  return {
    id: sesion.id,
    cliente_id: sesion.clienteId,
    plan_id: sesion.planId,
    dia_plan: sesion.numeroDia,
    fecha: sesion.fecha.toISOString(),
    ejercicios: sesion.ejerciciosRealizados.map((item) => ({
      ejercicio_id: item.ejercicioId,
      series: item.series.valor,
      repeticiones: item.repeticiones.valor,
      carga_kg: item.carga?.kg ?? null,
    })),
  };
}

// Respuesta de GET /sesiones/plan-vigente para precargar el formulario de CU8
// en menos de 90 s (OKR 1 / KR 1.1).
export function aRespuestaDePlanParaSesion(plan: PlanParaSesion) {
  return {
    plan_id: plan.planId,
    nombre: plan.nombre,
    cantidad_dias: plan.cantidadDias,
    dias: plan.dias.map((dia) => ({
      numero_dia: dia.numeroDia,
      ejercicios: dia.ejercicios.map((ejercicio) => ({
        ejercicio_id: ejercicio.ejercicioId,
        nombre: ejercicio.nombre,
        series: ejercicio.series,
        repeticiones: ejercicio.repeticiones,
        carga_kg: ejercicio.cargaKg,
      })),
    })),
  };
}

// Respuesta de GET /clientes/:clienteId/sesiones (CU9, HU-009):
// proyeccion plana de solo lectura en snake_case con fecha ISO 8601.
export function aRespuestaDeHistorialSesiones(
  sesiones: readonly SesionHistorialConNombres[],
) {
  return sesiones.map((sesion) => ({
    id: sesion.id,
    cliente_id: sesion.clienteId,
    plan_id: sesion.planId,
    dia_plan: sesion.numeroDia,
    fecha: sesion.fecha.toISOString(),
    ejercicios: sesion.ejercicios.map((ejercicio) => ({
      ejercicio_id: ejercicio.ejercicioId,
      nombre: ejercicio.nombre,
      series: ejercicio.series,
      repeticiones: ejercicio.repeticiones,
      carga_kg: ejercicio.cargaKg,
    })),
  }));
}
