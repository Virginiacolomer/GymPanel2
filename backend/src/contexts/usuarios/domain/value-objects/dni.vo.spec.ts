import { DniInvalidoError } from '../errores-usuario';
import { Dni } from './dni.vo';

describe('Dni Value Object', () => {
  it('acepta 7 u 8 digitos sin puntos y recorta espacios', () => {
    expect(Dni.crear('7123456').valor).toBe('7123456');
    expect(Dni.crear('  38123456  ').valor).toBe('38123456');
  });

  it('rechaza largos distintos, puntos, letras o simbolos', () => {
    for (const invalido of [
      '',
      '123456',
      '123456789',
      '38.123.456',
      '3812345A',
      '<script>',
    ]) {
      expect(() => Dni.crear(invalido)).toThrow(DniInvalidoError);
    }
  });
});
