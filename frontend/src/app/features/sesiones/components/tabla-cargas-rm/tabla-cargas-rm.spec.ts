import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TablaCargasRmComponent } from './tabla-cargas-rm';
import { calcular1RM } from '../../models/calculadora-1rm.model';

describe('TablaCargasRmComponent', () => {
  let fixture: ComponentFixture<TablaCargasRmComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TablaCargasRmComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(TablaCargasRmComponent);
  });

  it('renderiza las 6 tarjetas y resalta la que coincide con las repeticiones ingresadas (CA-010.6, CA-010.7)', () => {
    const resultado = calcular1RM(80, 8);
    fixture.componentRef.setInput('equivalencias', resultado.equivalencias);
    fixture.componentRef.setInput('repeticionesIngresadas', 8);
    fixture.detectChanges();

    const items = fixture.nativeElement.querySelectorAll('.target-item');
    expect(items.length).toBe(6);

    const resaltado = fixture.nativeElement.querySelector('.target-item.highlighted');
    expect(resaltado).not.toBeNull();
    expect(resaltado.getAttribute('data-reps')).toBe('8');
  });

  it('no renderiza la grilla cuando la lista de equivalencias esta vacia', () => {
    fixture.componentRef.setInput('equivalencias', []);
    fixture.componentRef.setInput('repeticionesIngresadas', null);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.targets-section')).toBeNull();
  });
});
