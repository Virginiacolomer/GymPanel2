import { DatosPlan, PlanEntrenamiento } from './plan-entrenamiento';
import {
  EjercicioRepetidoEnPlanError,
  PlanEditadoAsignadoNoSeEliminaError,
  PlanEnHistorialNoSeEliminaError,
  PlanExcedeDiasDelClienteError,
  PlanPredeterminadoNoSeEliminaError,
  SemanaInvalidaError,
} from './errores-planes';
import { Prescripcion } from './prescripcion';

const datos = (cambios: Partial<DatosPlan> = {}): DatosPlan => ({
  nombre: '  Fuerza  ',
  descripcion: '  Plan base  ',
  cantidadDias: 1,
  ejercicios: [[10], null, null, null, null, null, null],
  repeticiones: [['4x10'], null, null, null, null, null, null],
  ...cambios,
});

describe('PlanEntrenamiento', () => {
  describe('al crearse', () => {
    it('crearPredeterminado arma un plan predeterminado con nombre y descripcion recortados', () => {
      const plan = PlanEntrenamiento.crearPredeterminado(datos());

      expect(plan.tipo).toBe('predeterminado');
      expect(plan.nombre).toBe('Fuerza');
      expect(plan.descripcion).toBe('Plan base');
      expect(plan.descripcionesDias).toBeNull();
    });

    it('crearEditado arma una copia editada', () => {
      expect(PlanEntrenamiento.crearEditado(datos()).tipo).toBe('editado');
    });

    it('sin descripcion queda en null, pero una descripcion vacia se conserva', () => {
      expect(
        PlanEntrenamiento.crearPredeterminado(datos({ descripcion: undefined }))
          .descripcion,
      ).toBeNull();
      expect(
        PlanEntrenamiento.crearPredeterminado(datos({ descripcion: '' }))
          .descripcion,
      ).toBe('');
    });

    it('rechaza una semana invalida', () => {
      expect(() =>
        PlanEntrenamiento.crearPredeterminado(datos({ ejercicios: [] })),
      ).toThrow(SemanaInvalidaError);
    });
  });

  describe('editar', () => {
    it('cambia solo lo que se envia y una descripcion vacia pasa a null', () => {
      const plan = PlanEntrenamiento.crearPredeterminado(datos());

      plan.editar({ nombre: ' Nuevo ', descripcion: '' });

      expect(plan.nombre).toBe('Nuevo');
      expect(plan.descripcion).toBeNull();
      expect(plan.semana.cantidadDias).toBe(1);
    });

    it('revalida la semana combinando lo enviado con lo que ya tenia', () => {
      const plan = PlanEntrenamiento.crearPredeterminado(datos());

      expect(() => plan.editar({ cantidadDias: 2 })).toThrow(
        'El dia 2 debe tener un arreglo con al menos un id de ejercicio.',
      );
    });

    it('no cambia nada si la semana nueva es invalida', () => {
      const plan = PlanEntrenamiento.crearPredeterminado(datos());

      expect(() => plan.editar({ nombre: 'Otro', cantidadDias: 2 })).toThrow(
        SemanaInvalidaError,
      );
      expect(plan.nombre).toBe('Fuerza');
    });
  });

  describe('crearPersonalizado (CU6)', () => {
    const datosPorDias = (dias: number) => ({
      nombre: '  Hipertrofia 5 dias ',
      dias: Array.from({ length: dias }, (_, i) => ({
        numeroDia: i + 1,
        ejercicios: [
          { ejercicioId: i + 1, prescripcion: Prescripcion.crear(4, 8, 60) },
        ],
      })),
    });

    it('arma un plan personalizado (editado) por dias con sus prescripciones', () => {
      const plan = PlanEntrenamiento.crearPersonalizado(datosPorDias(5));

      expect(plan.tipo).toBe('editado');
      expect(plan.nombre).toBe('Hipertrofia 5 dias');
      expect(plan.semana.cantidadDias).toBe(5);
      expect(plan.semana.prescripciones[4]).toEqual([
        Prescripcion.crear(4, 8, 60),
      ]);
    });

    it('R6 / E5: rechaza un ejercicio repetido en el plan', () => {
      const datos = datosPorDias(3);
      datos.dias[2].ejercicios[0].ejercicioId = 1;

      expect(() => PlanEntrenamiento.crearPersonalizado(datos)).toThrow(
        new EjercicioRepetidoEnPlanError(1),
      );
    });
  });

  describe('R4: dias del plan frente a los dias por semana del cliente', () => {
    const planDe = (cantidadDias: number) =>
      PlanEntrenamiento.crearPersonalizado({
        nombre: 'Plan',
        dias: Array.from({ length: cantidadDias }, (_, i) => ({
          numeroDia: i + 1,
          ejercicios: [
            { ejercicioId: i + 1, prescripcion: Prescripcion.crear(4, 8) },
          ],
        })),
      });

    const clienteDe = (diasPorSemana: number | null) => ({
      id: 1,
      activo: true,
      diasPorSemana,
    });

    it('E3: un plan de 5 dias no entra en un cliente de 3 dias', () => {
      expect(() => planDe(5).verificarDiasDelCliente(clienteDe(3))).toThrow(
        new PlanExcedeDiasDelClienteError(5, 3),
      );
    });

    it('E1: un plan de 5 dias entra en un cliente de 5 dias', () => {
      expect(() =>
        planDe(5).verificarDiasDelCliente(clienteDe(5)),
      ).not.toThrow();
    });

    it('R5: el plan puede tener menos dias que el cliente', () => {
      expect(() =>
        planDe(2).verificarDiasDelCliente(clienteDe(3)),
      ).not.toThrow();
    });

    it('sin dias por semana cargados no se puede verificar y no se rechaza', () => {
      expect(() =>
        planDe(7).verificarDiasDelCliente(clienteDe(null)),
      ).not.toThrow();
    });
  });

  describe('eliminar', () => {
    const sinAsignaciones = { vigentes: 0, reemplazadas: 0 };

    it('un predeterminado no se elimina nunca', () => {
      const plan = PlanEntrenamiento.crearPredeterminado(datos());
      expect(() => plan.verificarQueSePuedeEliminar(sinAsignaciones)).toThrow(
        PlanPredeterminadoNoSeEliminaError,
      );
    });

    it('un editado vigente para algun cliente no se elimina', () => {
      const plan = PlanEntrenamiento.crearEditado(datos());
      expect(() =>
        plan.verificarQueSePuedeEliminar({ vigentes: 1, reemplazadas: 0 }),
      ).toThrow(PlanEditadoAsignadoNoSeEliminaError);
      expect(() =>
        plan.verificarQueSePuedeEliminar(sinAsignaciones),
      ).not.toThrow();
    });

    it('R10: un editado REEMPLAZADO es historial y no se elimina', () => {
      const plan = PlanEntrenamiento.crearEditado(datos());
      expect(() =>
        plan.verificarQueSePuedeEliminar({ vigentes: 0, reemplazadas: 1 }),
      ).toThrow(PlanEnHistorialNoSeEliminaError);
    });
  });
});
