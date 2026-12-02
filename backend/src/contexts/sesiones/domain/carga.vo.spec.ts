import { Carga } from './carga.vo';
import { CargaInvalidaError } from './errores-sesiones';

describe('Carga (VO)', () => {
  it('crea una carga valida en kg incluyendo 0 y decimales', () => {
    expect(Carga.crear(0).kg).toBe(0);
    expect(Carga.crear(62.5).kg).toBe(62.5);
    expect(Carga.crear(62.556).kg).toBe(62.56);
    expect(Carga.crear(62.5).equals(Carga.crear(62.5))).toBe(true);
  });

  it('admite valor opcional null o undefined', () => {
    expect(Carga.opcional(null)).toBeNull();
    expect(Carga.opcional(undefined)).toBeNull();
    expect(Carga.opcional(80)?.kg).toBe(80);
  });

  it.each([-0.5, -5, Number.NaN, Number.POSITIVE_INFINITY])(
    'rechaza carga invalida %p',
    (invalido) => {
      expect(() => Carga.crear(invalido)).toThrow(CargaInvalidaError);
    },
  );
});
