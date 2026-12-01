import { SemanaDeEntrenamiento } from './semana-de-entrenamiento';
import {
  EjercicioRepetidoEnPlanError,
  SemanaInvalidaError,
} from './errores-planes';
import { Prescripcion } from './prescripcion';

// Semana de 1 dia activo con un ejercicio; el resto en null.
const ejerciciosUnDia = () => [[10], null, null, null, null, null, null];
const repeticionesUnDia = () => [['4x10'], null, null, null, null, null, null];

describe('SemanaDeEntrenamiento', () => {
  it('crea una semana valida y recorta los espacios de las repeticiones', () => {
    const repeticiones = repeticionesUnDia();
    repeticiones[0] = ['  4x10  '];

    const semana = SemanaDeEntrenamiento.crear(
      1,
      ejerciciosUnDia(),
      repeticiones,
    );

    expect(semana.cantidadDias).toBe(1);
    expect(semana.ejercicios).toEqual(ejerciciosUnDia());
    expect(semana.repeticiones).toEqual(repeticionesUnDia());
  });

  it('exige exactamente 7 posiciones en ejercicios y en repeticiones', () => {
    expect(() =>
      SemanaDeEntrenamiento.crear(1, [[10]], repeticionesUnDia()),
    ).toThrow(
      new SemanaInvalidaError(
        'La columna ejercicios debe contener exactamente 7 posiciones.',
      ),
    );
    expect(() =>
      SemanaDeEntrenamiento.crear(1, ejerciciosUnDia(), [['4x10']]),
    ).toThrow(
      new SemanaInvalidaError(
        'La columna repeticiones debe contener exactamente 7 posiciones.',
      ),
    );
  });

  it('los dias que exceden cantidadDias deben venir en null', () => {
    const ejercicios = ejerciciosUnDia();
    ejercicios[1] = [10];

    expect(() =>
      SemanaDeEntrenamiento.crear(1, ejercicios, repeticionesUnDia()),
    ).toThrow(
      'El dia 2 debe enviarse como null porque excede la cantidad de dias configurada.',
    );

    const repeticiones = repeticionesUnDia();
    repeticiones[1] = ['3x8'];
    expect(() =>
      SemanaDeEntrenamiento.crear(1, ejerciciosUnDia(), repeticiones),
    ).toThrow(
      'El dia 2 de repeticiones debe enviarse como null porque excede la cantidad de dias configurada.',
    );
  });

  it('cada dia activo tiene al menos un ejercicio y una repeticion', () => {
    const ejercicios = ejerciciosUnDia();
    ejercicios[0] = [];
    expect(() =>
      SemanaDeEntrenamiento.crear(1, ejercicios, repeticionesUnDia()),
    ).toThrow(
      'El dia 1 debe tener un arreglo con al menos un id de ejercicio.',
    );

    const repeticiones = repeticionesUnDia();
    repeticiones[0] = null;
    expect(() =>
      SemanaDeEntrenamiento.crear(1, ejerciciosUnDia(), repeticiones),
    ).toThrow('El dia 1 de repeticiones debe tener al menos un valor.');
  });

  it('los ids de ejercicio son enteros mayores a 0', () => {
    const ejercicios = ejerciciosUnDia();
    ejercicios[0] = [0];
    expect(() =>
      SemanaDeEntrenamiento.crear(1, ejercicios, repeticionesUnDia()),
    ).toThrow(
      'Todos los ids de ejercicios deben ser enteros mayores a 0. Error en el dia 1.',
    );
  });

  it('una repeticion vacia no es valida', () => {
    const repeticiones = repeticionesUnDia();
    repeticiones[0] = ['   '];
    expect(() =>
      SemanaDeEntrenamiento.crear(1, ejerciciosUnDia(), repeticiones),
    ).toThrow('La repeticion de la posicion 1 del dia 1 es obligatoria.');
  });

  it('ejercicios y repeticiones de un dia tienen la misma cantidad', () => {
    const repeticiones = repeticionesUnDia();
    repeticiones[0] = ['4x10', '3x8'];
    expect(() =>
      SemanaDeEntrenamiento.crear(1, ejerciciosUnDia(), repeticiones),
    ).toThrow(
      'El dia 1 debe tener la misma cantidad de ejercicios y repeticiones.',
    );
  });

  it('reconstruir no vuelve a validar los datos guardados', () => {
    const semana = SemanaDeEntrenamiento.reconstruir(3, [], []);
    expect(semana.cantidadDias).toBe(3);
  });

  describe('R6 / E5: un ejercicio una sola vez en el plan', () => {
    it('rechaza el mismo ejercicio en el dia 1 y en el dia 3', () => {
      const sentadilla = 10;
      expect(() =>
        SemanaDeEntrenamiento.crear(
          3,
          [[sentadilla], [20], [sentadilla], null, null, null, null],
          [['4x8'], ['4x8'], ['3x6'], null, null, null, null],
        ),
      ).toThrow(new EjercicioRepetidoEnPlanError(sentadilla));
    });

    it('rechaza el mismo ejercicio dos veces en un mismo dia', () => {
      expect(() =>
        SemanaDeEntrenamiento.crear(
          1,
          [[10, 10], null, null, null, null, null, null],
          [['4x8', '3x8'], null, null, null, null, null, null],
        ),
      ).toThrow(EjercicioRepetidoEnPlanError);
    });
  });

  describe('prescripciones', () => {
    it('crear interpreta el texto de repeticiones; si no se puede, queda null', () => {
      const semana = SemanaDeEntrenamiento.crear(
        1,
        [[10, 20], null, null, null, null, null, null],
        [['4x8 60 kg', '12-10-8'], null, null, null, null, null, null],
      );

      expect(semana.prescripciones[0]).toEqual([
        Prescripcion.crear(4, 8, 60),
        null,
      ]);
      expect(semana.prescripciones[1]).toBeNull();
    });

    it('reconstruir usa las prescripciones guardadas si las hay', () => {
      const guardadas = [
        [Prescripcion.crear(5, 5, 100)],
        null,
        null,
        null,
        null,
        null,
        null,
      ];
      const semana = SemanaDeEntrenamiento.reconstruir(
        1,
        ejerciciosUnDia(),
        repeticionesUnDia(),
        guardadas,
      );
      expect(semana.prescripciones).toBe(guardadas);
    });
  });

  describe('desdeDias (CU6)', () => {
    const dia = (numeroDia: number, ejercicioId: number) => ({
      numeroDia,
      ejercicios: [{ ejercicioId, prescripcion: Prescripcion.crear(4, 8, 60) }],
    });

    it('arma la semana de 7 posiciones a partir de los dias', () => {
      const semana = SemanaDeEntrenamiento.desdeDias([dia(2, 20), dia(1, 10)]);

      expect(semana.cantidadDias).toBe(2);
      expect(semana.ejercicios).toEqual([
        [10],
        [20],
        null,
        null,
        null,
        null,
        null,
      ]);
      expect(semana.repeticiones).toEqual([
        ['4x8 60 kg'],
        ['4x8 60 kg'],
        null,
        null,
        null,
        null,
        null,
      ]);
      expect(semana.prescripciones[0]).toEqual([Prescripcion.crear(4, 8, 60)]);
    });

    it('exige entre 1 y 7 dias', () => {
      expect(() => SemanaDeEntrenamiento.desdeDias([])).toThrow(
        new SemanaInvalidaError('El plan debe tener entre 1 y 7 dias.'),
      );
      const ochoDias = Array.from({ length: 8 }, (_, i) => dia(i + 1, i + 1));
      expect(() => SemanaDeEntrenamiento.desdeDias(ochoDias)).toThrow(
        SemanaInvalidaError,
      );
    });

    it('los dias se numeran desde 1 sin saltos ni repetidos', () => {
      const error = new SemanaInvalidaError(
        'Los dias del plan deben numerarse desde 1 y sin saltos ni repetidos.',
      );
      expect(() =>
        SemanaDeEntrenamiento.desdeDias([dia(1, 10), dia(3, 20)]),
      ).toThrow(error);
      expect(() =>
        SemanaDeEntrenamiento.desdeDias([dia(1, 10), dia(1, 20)]),
      ).toThrow(error);
    });

    it('cada dia tiene al menos un ejercicio planificado', () => {
      expect(() =>
        SemanaDeEntrenamiento.desdeDias([{ numeroDia: 1, ejercicios: [] }]),
      ).toThrow(
        'El dia 1 debe tener un arreglo con al menos un id de ejercicio.',
      );
    });

    it('aplica R6 tambien al armar por dias', () => {
      expect(() =>
        SemanaDeEntrenamiento.desdeDias([dia(1, 10), dia(2, 10)]),
      ).toThrow(new EjercicioRepetidoEnPlanError(10));
    });
  });
});
