import { RangoFechasInvalidoError } from './errores-sesiones';
import { RangoFechas } from './rango-fechas.vo';

describe('RangoFechas (VO dominio CU9)', () => {
  it('acepta consulta sin fechas para devolver historial completo (CA-009.3)', () => {
    const rango = RangoFechas.crear(undefined, undefined);
    expect(rango.desde).toBeNull();
    expect(rango.hasta).toBeNull();
  });

  it('normaliza fechas YYYY-MM-DD para incluir inicio y fin de dia (CA-009.2)', () => {
    const rango = RangoFechas.crear('2026-11-01', '2026-11-30');
    expect(rango.desde?.toISOString()).toBe('2026-11-01T00:00:00.000Z');
    expect(rango.hasta?.toISOString()).toBe('2026-11-30T23:59:59.999Z');
  });

  it('permite un mismo dia como desde y hasta (rango inclusivo de 1 dia)', () => {
    const rango = RangoFechas.crear('2026-12-01', '2026-12-01');
    expect(rango.desde?.toISOString()).toBe('2026-12-01T00:00:00.000Z');
    expect(rango.hasta?.toISOString()).toBe('2026-12-01T23:59:59.999Z');
  });

  it('rechaza cuando fecha desde es posterior a fecha hasta (CA-009.5)', () => {
    expect(() => RangoFechas.crear('2026-12-10', '2026-12-01')).toThrow(
      RangoFechasInvalidoError,
    );
  });

  it('rechaza fechas inexistentes o con formato invalido', () => {
    expect(() => RangoFechas.crear('2026-02-31', undefined)).toThrow(
      RangoFechasInvalidoError,
    );
    expect(() => RangoFechas.crear(undefined, 'fecha-invalida')).toThrow(
      RangoFechasInvalidoError,
    );
  });
});
