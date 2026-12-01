import { Ejercicio } from './ejercicio';
import { NombreEjercicio } from './nombre-ejercicio.vo';

describe('Ejercicio', () => {
  it('crea un ejercicio con descripcion limpia y la deja null si se omite o son espacios', () => {
    const conDescripcion = Ejercicio.crear({
      id: 1,
      nombre: NombreEjercicio.crear('press banca'),
      descripcion: '   Empuje horizontal en banco plano   ',
      grupoMuscularId: 2,
    });
    expect(conDescripcion.descripcion).toBe('Empuje horizontal en banco plano');

    const sinDescripcion = Ejercicio.crear({
      id: 2,
      nombre: NombreEjercicio.crear('sentadilla'),
      grupoMuscularId: 3,
    });
    expect(sinDescripcion.descripcion).toBeNull();

    const conEspacios = Ejercicio.crear({
      id: 3,
      nombre: NombreEjercicio.crear('remo con barra'),
      descripcion: '     ',
      grupoMuscularId: 4,
    });
    expect(conEspacios.descripcion).toBeNull();
  });

  it('permite actualizar o limpiar la descripcion del ejercicio', () => {
    const ejercicio = Ejercicio.crear({
      id: 1,
      nombre: NombreEjercicio.crear('peso muerto'),
      grupoMuscularId: 4,
    });

    ejercicio.actualizarDescripcion('  Bisagra de cadera  ');
    expect(ejercicio.descripcion).toBe('Bisagra de cadera');

    ejercicio.actualizarDescripcion('   ');
    expect(ejercicio.descripcion).toBeNull();
  });
});
