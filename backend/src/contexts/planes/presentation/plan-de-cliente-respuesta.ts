import { PlanCreadoYAsignado } from '../application/crear-y-asignar-plan';

// Respuesta de POST /planes (CU6, Paso 11): snake_case, dias numerados con
// sus ejercicios planificados y prescripciones. carga_kg en null si el
// entrenador no la indico.
export function aRespuestaDePlanDeCliente({
  planId,
  clienteId,
  plan,
}: PlanCreadoYAsignado) {
  const { ejercicios, prescripciones } = plan.semana;

  const dias = ejercicios.flatMap((idsDelDia, index) =>
    idsDelDia
      ? [
          {
            numero_dia: index + 1,
            ejercicios: idsDelDia.map((ejercicioId, posicion) => {
              const prescripcion = prescripciones[index]?.[posicion] ?? null;
              return {
                ejercicio_id: ejercicioId,
                series: prescripcion?.series ?? null,
                repeticiones: prescripcion?.repeticiones ?? null,
                carga_kg: prescripcion?.cargaKg ?? null,
              };
            }),
          },
        ]
      : [],
  );

  return {
    id: planId,
    cliente_id: clienteId,
    nombre: plan.nombre,
    descripcion: plan.descripcion,
    estado: 'VIGENTE' as const,
    dias,
  };
}
