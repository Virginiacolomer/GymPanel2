import { ApellidoInvalidoError, NombreInvalidoError } from '../errores-usuario';
import { NombrePersona } from './nombre-persona.vo';

describe('NombrePersona Value Object', () => {
  it('acepta letras con acentos, espacios, apostrofes y guiones y recorta extremos', () => {
    expect(NombrePersona.crear('  María José  ', 'nombre').valor).toBe(
      'María José',
    );
    expect(
      NombrePersona.crear("O'Connor Pérez-González", 'apellido').valor,
    ).toBe("O'Connor Pérez-González");
  });

  it('rechaza digitos, vacio y simbolos no permitidos (XSS/SQLi)', () => {
    for (const invalido of [
      '',
      '   ',
      'Juan123',
      "<script>alert('xss')</script>",
      '<img src=x onerror=alert(1)>',
      "' OR 1=1 --",
    ]) {
      expect(() => NombrePersona.crear(invalido, 'nombre')).toThrow(
        NombreInvalidoError,
      );
      expect(() => NombrePersona.crear(invalido, 'apellido')).toThrow(
        ApellidoInvalidoError,
      );
    }
  });
});
