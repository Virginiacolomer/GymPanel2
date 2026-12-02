import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  EvaluacionFisicaResponse,
  ResumenEvolucionResponse,
} from '../../models/evaluacion-fisica.model';
import { GraficoEvolucionFisicaComponent } from './grafico-evolucion-fisica';

describe('GraficoEvolucionFisicaComponent (CU11)', () => {
  let fixture: ComponentFixture<GraficoEvolucionFisicaComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GraficoEvolucionFisicaComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(GraficoEvolucionFisicaComponent);
  });

  it('muestra variaciones acumuladas (-1.7 kg) y barras para 3 evaluaciones (KR 1.3)', () => {
    const evaluaciones: EvaluacionFisicaResponse[] = [
      {
        id: 1,
        cliente_id: 7,
        fecha: '2026-09-01T10:00:00.000Z',
        peso_corporal_kg: 78.5,
        cintura_cm: 86,
        masa_magra_kg: 61.2,
        notas: null,
      },
      {
        id: 2,
        cliente_id: 7,
        fecha: '2026-10-01T10:00:00.000Z',
        peso_corporal_kg: 77.2,
        cintura_cm: 84,
        masa_magra_kg: 62,
        notas: null,
      },
      {
        id: 3,
        cliente_id: 7,
        fecha: '2026-11-01T10:00:00.000Z',
        peso_corporal_kg: 76.8,
        cintura_cm: 82,
        masa_magra_kg: 63.4,
        notas: 'Muy bien',
      },
    ];
    const resumen: ResumenEvolucionResponse = {
      total_registros: 3,
      peso_actual_kg: 76.8,
      delta_peso_desde_inicio_kg: -1.7,
      delta_peso_ultimo_cambio_kg: -0.4,
      cintura_actual_cm: 82,
      delta_cintura_desde_inicio_cm: -4,
      masa_magra_actual_kg: 63.4,
      delta_masa_magra_desde_inicio_kg: 2.2,
    };

    fixture.componentRef.setInput('evaluaciones', evaluaciones);
    fixture.componentRef.setInput('resumen', resumen);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.bar-col').length).toBe(3);
    expect(
      fixture.nativeElement.querySelector('[data-testid="delta-peso-inicio"]').textContent,
    ).toContain('-1.7 kg');
    expect(
      fixture.nativeElement.querySelector('[data-testid="delta-peso-ultimo"]').textContent,
    ).toContain('-0.4 kg');
  });
});
