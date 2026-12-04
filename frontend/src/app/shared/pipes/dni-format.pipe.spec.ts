import { DniFormatPipe } from './dni-format.pipe';

describe('DniFormatPipe', () => {
  const pipe = new DniFormatPipe();

  it('formatea DNI de 8 digitos con puntos de miles', () => {
    expect(pipe.transform('44305331')).toBe('44.305.331');
  });

  it('formatea DNI de 7 digitos con puntos de miles', () => {
    expect(pipe.transform('7123456')).toBe('7.123.456');
  });

  it('mantiene el formato si ya llega con puntos', () => {
    expect(pipe.transform('30.111.222')).toBe('30.111.222');
  });

  it('devuelve cadena vacia para null, undefined o vacio', () => {
    expect(pipe.transform(null)).toBe('');
    expect(pipe.transform(undefined)).toBe('');
    expect(pipe.transform('   ')).toBe('');
  });

  it('devuelve el texto original si no es numerico', () => {
    expect(pipe.transform('SIN-DNI')).toBe('SIN-DNI');
  });
});
