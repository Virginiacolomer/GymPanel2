import { EjerciciosQuery } from '../../ejercicios/contrato';
import { PlanVigente, PlanesQuery } from '../../planes/contrato';
import { ClienteSinPlanVigenteError } from '../domain/errores-sesiones';
import { ConsultarPlanParaSesion } from './consultar-plan-para-sesion';

describe('ConsultarPlanParaSesion (CU8)', () => {
  it('devuelve el plan vigente enriquecido con nombres de ejercicios', async () => {
    const plan: PlanVigente = {
      planId: 15,
      nombre: 'Hipertrofia 2 días',
      cantidadDias: 2,
      dias: [
        {
          numeroDia: 1,
          ejercicios: [
            { ejercicioId: 10, series: 4, repeticiones: 8, cargaKg: 60 },
            { ejercicioId: 11, series: 3, repeticiones: 12, cargaKg: null },
          ],
        },
        {
          numeroDia: 2,
          ejercicios: [
            { ejercicioId: 10, series: 3, repeticiones: 10, cargaKg: 55 },
          ],
        },
      ],
    };

    const buscarPlanVigente = jest
      .fn<Promise<PlanVigente | null>, [number]>()
      .mockResolvedValue(plan);
    const buscarNombrePorId = jest
      .fn<Promise<string | null>, [number]>()
      .mockImplementation((id) => {
        if (id === 10) return Promise.resolve('Press banca');
        return Promise.resolve(null);
      });

    const planes: PlanesQuery = { buscarPlanVigente };
    const ejercicios: EjerciciosQuery = { buscarNombrePorId };
    const casoDeUso = new ConsultarPlanParaSesion(planes, ejercicios);

    const resultado = await casoDeUso.ejecutar(7);

    expect(buscarPlanVigente).toHaveBeenCalledWith(7);
    expect(buscarNombrePorId).toHaveBeenCalledTimes(2);
    expect(resultado).toEqual({
      planId: 15,
      nombre: 'Hipertrofia 2 días',
      cantidadDias: 2,
      dias: [
        {
          numeroDia: 1,
          ejercicios: [
            {
              ejercicioId: 10,
              nombre: 'Press banca',
              series: 4,
              repeticiones: 8,
              cargaKg: 60,
            },
            {
              ejercicioId: 11,
              nombre: 'Ejercicio #11',
              series: 3,
              repeticiones: 12,
              cargaKg: null,
            },
          ],
        },
        {
          numeroDia: 2,
          ejercicios: [
            {
              ejercicioId: 10,
              nombre: 'Press banca',
              series: 3,
              repeticiones: 10,
              cargaKg: 55,
            },
          ],
        },
      ],
    });
  });

  it('lanza ClienteSinPlanVigenteError si el cliente no tiene plan asignado (E13)', async () => {
    const buscarPlanVigente = jest
      .fn<Promise<PlanVigente | null>, [number]>()
      .mockResolvedValue(null);
    const buscarNombrePorId = jest.fn<Promise<string | null>, [number]>();

    const casoDeUso = new ConsultarPlanParaSesion(
      { buscarPlanVigente },
      { buscarNombrePorId },
    );

    await expect(casoDeUso.ejecutar(7)).rejects.toThrow(
      ClienteSinPlanVigenteError,
    );
    expect(buscarNombrePorId).not.toHaveBeenCalled();
  });
});
