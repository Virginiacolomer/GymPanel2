import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SesionHistorialResponse } from '../../models/sesion.model';
import {
  ListaHistorialSesionesComponent,
  MENSAJE_HISTORIAL_VACIO,
} from './lista-historial-sesiones';

describe('ListaHistorialSesionesComponent (CU9)', () => {
  let fixture: ComponentFixture<ListaHistorialSesionesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListaHistorialSesionesComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ListaHistorialSesionesComponent);
  });

  it('muestra el mensaje informativo cuando el periodo no tiene sesiones (CA-009.4)', () => {
    fixture.componentRef.setInput('sesiones', []);
    fixture.componentRef.setInput('cargando', false);
    fixture.detectChanges();

    const empty = fixture.nativeElement.querySelector('[data-testid="historial-vacio"]');
    expect(empty?.textContent).toContain(MENSAJE_HISTORIAL_VACIO);
  });

  it('renderiza sesiones en modo estrictamente solo lectura sin inputs ni botones de edicion (CA-009.1, CA-009.6)', () => {
    const sesiones: SesionHistorialResponse[] = [
      {
        id: 2,
        cliente_id: 7,
        plan_id: 5,
        dia_plan: 2,
        fecha: '2026-11-20T18:00:00.000Z',
        ejercicios: [
          {
            ejercicio_id: 2,
            nombre: 'PRESS DE BANCA',
            series: 4,
            repeticiones: 8,
            carga_kg: 50,
          },
        ],
      },
      {
        id: 1,
        cliente_id: 7,
        plan_id: 5,
        dia_plan: 1,
        fecha: '2026-11-18T18:00:00.000Z',
        ejercicios: [
          {
            ejercicio_id: 1,
            nombre: 'SENTADILLA',
            series: 4,
            repeticiones: 8,
            carga_kg: 62.5,
          },
        ],
      },
    ];

    fixture.componentRef.setInput('sesiones', sesiones);
    fixture.componentRef.setInput('cargando', false);
    fixture.detectChanges();

    const cards = fixture.nativeElement.querySelectorAll('.session-card');
    expect(cards.length).toBe(2);
    expect(cards[0].getAttribute('data-sesion-id')).toBe('2');
    expect(cards[1].textContent).toContain('62.5 kg');

    // CA-009.6 (R7): sin inputs ni botones para editar o borrar sesiones.
    expect(fixture.nativeElement.querySelectorAll('input, button').length).toBe(0);
  });
});
