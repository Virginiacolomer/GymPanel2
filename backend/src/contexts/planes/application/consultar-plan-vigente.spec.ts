import { ConsultarPlanVigente } from './consultar-plan-vigente';
import { PlanEntrenamiento } from '../domain/plan-entrenamiento';
import { PlanEntrenamientoRepository } from '../domain/plan-entrenamiento.repository';
import { AsignacionDePlan } from '../domain/asignacion-de-plan';
import { AsignacionDePlanRepository } from '../domain/asignacion-de-plan.repository';
import { Prescripcion } from '../domain/prescripcion';
import { SemanaDeEntrenamiento } from '../domain/semana-de-entrenamiento';

// Escenario del Paso 10: Tomas con "Fuerza 3 dias"; Lucia sin plan (E13).
const SENTADILLA = 1;
const PRESS_BANCA = 2;
const PESO_MUERTO = 3;
const TOMAS = 10;
const LUCIA = 11;
const FUERZA_3_DIAS = 100;

const fuerza3Dias = PlanEntrenamiento.reconstruir({
  id: FUERZA_3_DIAS,
  nombre: 'Fuerza 3 dias',
  descripcion: null,
  tipo: 'editado',
  semana: SemanaDeEntrenamiento.desdeDias([
    {
      numeroDia: 1,
      ejercicios: [
        { ejercicioId: SENTADILLA, prescripcion: Prescripcion.crear(4, 8, 60) },
      ],
    },
    {
      numeroDia: 2,
      ejercicios: [
        {
          ejercicioId: PRESS_BANCA,
          prescripcion: Prescripcion.crear(4, 8, 50),
        },
      ],
    },
    {
      numeroDia: 3,
      ejercicios: [
        {
          ejercicioId: PESO_MUERTO,
          prescripcion: Prescripcion.crear(3, 6, 80),
        },
      ],
    },
  ]),
  descripcionesDias: null,
});

const planes: Pick<PlanEntrenamientoRepository, 'buscarPorId'> = {
  buscarPorId: (id) =>
    Promise.resolve(id === FUERZA_3_DIAS ? fuerza3Dias : null),
};

const asignaciones: Pick<AsignacionDePlanRepository, 'buscarVigente'> = {
  buscarVigente: (clienteId) =>
    Promise.resolve(
      clienteId === TOMAS
        ? AsignacionDePlan.reconstruir({
            id: 1,
            clienteId: TOMAS,
            planId: FUERZA_3_DIAS,
            estado: 'VIGENTE',
            desde: new Date('2026-11-01T00:00:00.000Z'),
            hasta: null,
          })
        : null,
    ),
};

const query = new ConsultarPlanVigente(
  planes as PlanEntrenamientoRepository,
  asignaciones as AsignacionDePlanRepository,
);

describe('ConsultarPlanVigente (PlanesQuery)', () => {
  it('devuelve el plan vigente del cliente con sus dias y prescripciones', async () => {
    await expect(query.buscarPlanVigente(TOMAS)).resolves.toEqual({
      planId: FUERZA_3_DIAS,
      nombre: 'Fuerza 3 dias',
      cantidadDias: 3,
      dias: [
        {
          numeroDia: 1,
          ejercicios: [
            {
              ejercicioId: SENTADILLA,
              series: 4,
              repeticiones: 8,
              cargaKg: 60,
            },
          ],
        },
        {
          numeroDia: 2,
          ejercicios: [
            {
              ejercicioId: PRESS_BANCA,
              series: 4,
              repeticiones: 8,
              cargaKg: 50,
            },
          ],
        },
        {
          numeroDia: 3,
          ejercicios: [
            {
              ejercicioId: PESO_MUERTO,
              series: 3,
              repeticiones: 6,
              cargaKg: 80,
            },
          ],
        },
      ],
    });
  });

  it('E13: devuelve null si el cliente no tiene plan vigente', async () => {
    await expect(query.buscarPlanVigente(LUCIA)).resolves.toBeNull();
  });
});
