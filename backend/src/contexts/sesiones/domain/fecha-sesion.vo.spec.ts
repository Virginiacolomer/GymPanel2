import { FechaSesionInvalidaError } from './errores-sesiones';
import { FechaSesion } from './fecha-sesion.vo';

describe('FechaSesion (VO)', () => {
  const ahora = new Date('2026-12-01T18:00:00.000Z');
  const relojFijo = () => ahora;

  it('crea la fecha actual del servidor en formato ISO 8601', () => {
    const fecha = FechaSesion.ahora(relojFijo);
    expect(fecha.toISOString()).toBe('2026-12-01T18:00:00.000Z');
  });

  it('rechaza fechas futuras', () => {
    const futura = new Date('2026-12-02T00:00:00.000Z');
    expect(() => FechaSesion.desdeFecha(futura, relojFijo)).toThrow(
      FechaSesionInvalidaError,
    );
  });

  it('rechaza fechas invalidas', () => {
    expect(() =>
      FechaSesion.desdeFecha(new Date('invalida'), relojFijo),
    ).toThrow(FechaSesionInvalidaError);
  });
});
