import { Cantidad } from './cantidad.vo';
import { CantidadInvalidaError } from './errores-sesiones';

describe('Cantidad (VO)', () => {
  it('crea una cantidad valida cuando es entero mayor a 0', () => {
    const series = Cantidad.crear(4, 'series');
    expect(series.valor).toBe(4);
    expect(series.equals(Cantidad.crear(4, 'series'))).toBe(true);
  });

  it.each([0, -1, -10, 2.5, Number.NaN, Number.POSITIVE_INFINITY])(
    'rechaza el valor invalido %p',
    (invalido) => {
      expect(() => Cantidad.crear(invalido, 'repeticiones')).toThrow(
        CantidadInvalidaError,
      );
    },
  );
});
