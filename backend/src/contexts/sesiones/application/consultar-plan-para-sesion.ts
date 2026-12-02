import { Inject, Injectable } from '@nestjs/common';
import { EJERCICIOS_QUERY, EjerciciosQuery } from '../../ejercicios/contrato';
import { PLANES_QUERY, PlanesQuery } from '../../planes/contrato';
import { ClienteSinPlanVigenteError } from '../domain/errores-sesiones';

export interface EjercicioParaSesion {
  ejercicioId: number;
  nombre: string;
  series: number | null;
  repeticiones: number | null;
  cargaKg: number | null;
}

export interface DiaParaSesion {
  numeroDia: number;
  ejercicios: EjercicioParaSesion[];
}

export interface PlanParaSesion {
  planId: number;
  nombre: string;
  cantidadDias: number;
  dias: DiaParaSesion[];
}

// Consulta de soporte para precargar el formulario de CU8 con los ejercicios
// y prescripciones del plan vigente del cliente autenticado (OKR 1 / KR 1.1).
@Injectable()
export class ConsultarPlanParaSesion {
  constructor(
    @Inject(PLANES_QUERY)
    private readonly planes: PlanesQuery,
    @Inject(EJERCICIOS_QUERY)
    private readonly ejercicios: EjerciciosQuery,
  ) {}

  async ejecutar(clienteId: number): Promise<PlanParaSesion> {
    const plan = await this.planes.buscarPlanVigente(clienteId);
    if (!plan) {
      throw new ClienteSinPlanVigenteError();
    }

    const idsUnicos = Array.from(
      new Set(
        plan.dias.flatMap((dia) =>
          dia.ejercicios.map((ejercicio) => ejercicio.ejercicioId),
        ),
      ),
    );

    const entradas = await Promise.all(
      idsUnicos.map(async (id): Promise<[number, string]> => {
        const nombre = await this.ejercicios.buscarNombrePorId(id);
        return [id, nombre ?? `Ejercicio #${id}`];
      }),
    );
    const nombres = new Map<number, string>(entradas);

    return {
      planId: plan.planId,
      nombre: plan.nombre,
      cantidadDias: plan.cantidadDias,
      dias: plan.dias.map((dia) => ({
        numeroDia: dia.numeroDia,
        ejercicios: dia.ejercicios.map((ejercicio) => ({
          ejercicioId: ejercicio.ejercicioId,
          nombre:
            nombres.get(ejercicio.ejercicioId) ??
            `Ejercicio #${ejercicio.ejercicioId}`,
          series: ejercicio.series,
          repeticiones: ejercicio.repeticiones,
          cargaKg: ejercicio.cargaKg,
        })),
      })),
    };
  }
}
