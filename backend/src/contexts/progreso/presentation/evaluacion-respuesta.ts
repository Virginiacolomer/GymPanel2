import { EvolucionFisicaResultado } from '../application/consultar-evolucion-fisica';
import { EvaluacionFisica } from '../domain/evaluacion-fisica';

export function aRespuestaDeEvaluacion(evaluacion: EvaluacionFisica) {
  return {
    id: evaluacion.id,
    cliente_id: evaluacion.clienteId,
    fecha: evaluacion.fecha.toISOString(),
    peso_corporal_kg: evaluacion.pesoCorporal.kg,
    cintura_cm: evaluacion.cintura?.valor ?? null,
    masa_magra_kg: evaluacion.masaMagra?.valor ?? null,
    notas: evaluacion.notas,
  };
}

export function aRespuestaDeEvolucion(resultado: EvolucionFisicaResultado) {
  return {
    evaluaciones: resultado.evaluaciones.map((ev) =>
      aRespuestaDeEvaluacion(ev),
    ),
    resumen_evolucion: {
      total_registros: resultado.resumen.totalRegistros,
      peso_actual_kg: resultado.resumen.pesoActualKg,
      delta_peso_desde_inicio_kg: resultado.resumen.deltaPesoDesdeInicioKg,
      delta_peso_ultimo_cambio_kg: resultado.resumen.deltaPesoUltimoCambioKg,
      cintura_actual_cm: resultado.resumen.cinturaActualCm,
      delta_cintura_desde_inicio_cm:
        resultado.resumen.deltaCinturaDesdeInicioCm,
      masa_magra_actual_kg: resultado.resumen.masaMagraActualKg,
      delta_masa_magra_desde_inicio_kg:
        resultado.resumen.deltaMasaMagraDesdeInicioKg,
    },
  };
}
