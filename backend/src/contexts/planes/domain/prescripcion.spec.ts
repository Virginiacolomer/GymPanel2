import { Prescripcion } from './prescripcion';
import { PrescripcionInvalidaError } from './errores-planes';

describe('Prescripcion', () => {
  it('series x repeticiones con carga opcional en kg', () => {
    const conCarga = Prescripcion.crear(4, 8, 60);
    expect(conCarga.series).toBe(4);
    expect(conCarga.repeticiones).toBe(8);
    expect(conCarga.cargaKg).toBe(60);

    expect(Prescripcion.crear(3, 10).cargaKg).toBeNull();
  });

  it('acepta carga 0 y cargas con decimales (62,5 kg)', () => {
    expect(Prescripcion.crear(4, 8, 0).cargaKg).toBe(0);
    expect(Prescripcion.crear(4, 8, 62.5).cargaKg).toBe(62.5);
  });

  it('series y repeticiones son enteros mayores a 0 (Cantidad)', () => {
    expect(() => Prescripcion.crear(0, 8)).toThrow(
      new PrescripcionInvalidaError(
        'Las series deben ser un numero entero mayor a 0.',
      ),
    );
    expect(() => Prescripcion.crear(4, 2.5)).toThrow(
      new PrescripcionInvalidaError(
        'Las repeticiones deben ser un numero entero mayor a 0.',
      ),
    );
  });

  it('la carga no puede ser negativa (Peso >= 0)', () => {
    expect(() => Prescripcion.crear(4, 8, -1)).toThrow(
      new PrescripcionInvalidaError(
        'La carga debe ser un numero mayor o igual a 0 kg.',
      ),
    );
  });

  it('dos prescripciones con los mismos valores son iguales', () => {
    expect(
      Prescripcion.crear(4, 8, 60).equals(Prescripcion.crear(4, 8, 60)),
    ).toBe(true);
    expect(Prescripcion.crear(4, 8, 60).equals(Prescripcion.crear(4, 8))).toBe(
      false,
    );
  });

  describe('texto', () => {
    it('comoTexto arma el formato que leen las pantallas actuales', () => {
      expect(Prescripcion.crear(4, 8).comoTexto()).toBe('4x8');
      expect(Prescripcion.crear(4, 8, 62.5).comoTexto()).toBe('4x8 62.5 kg');
    });

    it('desdeTexto interpreta los formatos del formulario anterior', () => {
      expect(Prescripcion.desdeTexto('4x10')).toEqual(
        Prescripcion.crear(4, 10),
      );
      expect(Prescripcion.desdeTexto(' 3 X 12 ')).toEqual(
        Prescripcion.crear(3, 12),
      );
      expect(Prescripcion.desdeTexto('4x8 60 kg')).toEqual(
        Prescripcion.crear(4, 8, 60),
      );
      expect(Prescripcion.desdeTexto('3x6 - 62,5 kg')).toEqual(
        Prescripcion.crear(3, 6, 62.5),
      );
    });

    it('desdeTexto devuelve null si el texto no tiene la forma series x reps', () => {
      expect(Prescripcion.desdeTexto('12-10-8')).toBeNull();
      expect(Prescripcion.desdeTexto('al fallo')).toBeNull();
      expect(Prescripcion.desdeTexto('0x10')).toBeNull();
    });
  });
});
