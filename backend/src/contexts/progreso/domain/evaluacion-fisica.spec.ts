import {
  MedidaCorporalInvalidaError,
  PesoCorporalInvalidoError,
} from './errores-progreso';
import { EvaluacionFisica } from './evaluacion-fisica';
import { MedidaCorporal } from './medida-corporal.vo';
import { PesoCorporal } from './peso-corporal.vo';

describe('Dominio Progreso (CU11 / HU-011)', () => {
  it('acepta peso corporal positivo con hasta un decimal', () => {
    expect(PesoCorporal.crear(76.8).kg).toBe(76.8);
    expect(PesoCorporal.crear(80).kg).toBe(80);
  });

  it('rechaza peso corporal menor o igual a 0 o con mas de un decimal', () => {
    expect(() => PesoCorporal.crear(0)).toThrow(PesoCorporalInvalidoError);
    expect(() => PesoCorporal.crear(-5)).toThrow(PesoCorporalInvalidoError);
    expect(() => PesoCorporal.crear(76.85)).toThrow(PesoCorporalInvalidoError);
  });

  it('admite medidas opcionales nulas o positivas con hasta un decimal', () => {
    expect(MedidaCorporal.crearOpcional(null, 'cintura', 'cm')).toBeNull();
    expect(MedidaCorporal.crearOpcional(82.5, 'cintura', 'cm')?.valor).toBe(
      82.5,
    );
    expect(() => MedidaCorporal.crearOpcional(0, 'cintura', 'cm')).toThrow(
      MedidaCorporalInvalidaError,
    );
    expect(() =>
      MedidaCorporal.crearOpcional(63.45, 'masa magra', 'kg'),
    ).toThrow(MedidaCorporalInvalidaError);
  });

  it('crea EvaluacionFisica con fecha del servidor y recorta espacios en notas', () => {
    const fechaFija = new Date('2026-11-15T12:00:00.000Z');
    const ev = EvaluacionFisica.crear({
      clienteId: 7,
      pesoCorporalKg: 76.8,
      cinturaCm: 82,
      masaMagraKg: 63.4,
      notas: '  Me siento con más energía  ',
      fecha: fechaFija,
    });

    expect(ev.clienteId).toBe(7);
    expect(ev.fecha).toBe(fechaFija);
    expect(ev.pesoCorporal.kg).toBe(76.8);
    expect(ev.cintura?.valor).toBe(82);
    expect(ev.masaMagra?.valor).toBe(63.4);
    expect(ev.notas).toBe('Me siento con más energía');
  });

  it('convierte notas vacias o con solo espacios en null', () => {
    const ev = EvaluacionFisica.crear({
      clienteId: 7,
      pesoCorporalKg: 70,
      notas: '   ',
    });
    expect(ev.notas).toBeNull();
  });
});
