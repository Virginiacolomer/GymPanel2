import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Calculadora1RmPage } from './calculadora-1rm';
import {
  MENSAJE_ADVERTENCIA_PRECISION_EPLEY,
  MENSAJE_AVISO_ORIENTATIVO_1RM,
} from '../../models/calculadora-1rm.model';

describe('Calculadora1RmPage (HU-010)', () => {
  let component: Calculadora1RmPage;
  let fixture: ComponentFixture<Calculadora1RmPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Calculadora1RmPage],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Calculadora1RmPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('muestra el calculo inicial (80 kg x 6 reps -> 95 kg) y el aviso orientativo permanente (E19, CA-010.9)', () => {
    const rmText = fixture.nativeElement.querySelector('[data-testid="rm-estimado"]').textContent;
    expect(rmText).toContain('95');

    const aviso = fixture.nativeElement.querySelector('[data-testid="aviso-orientativo"]').textContent;
    expect(aviso).toContain(MENSAJE_AVISO_ORIENTATIVO_1RM);
  });

  it('recalcula al cambiar el formulario a 100 kg x 1 rep (CA-010.5, CA-010.7)', () => {
    component.form.patchValue({
      ejercicio: 'sentadilla-trasera',
      cargaKg: 100,
      repeticiones: 1,
    });
    fixture.detectChanges();

    expect(component.resultado().rmEstimadoKg).toBe(100);
    const resaltado = fixture.nativeElement.querySelector('.target-item.highlighted');
    expect(resaltado?.getAttribute('data-reps')).toBe('1');
  });

  it('muestra la advertencia de precision clinica cuando se ingresan mas de 10 reps (CA-010.8)', () => {
    component.form.patchValue({ cargaKg: 40, repeticiones: 14 });
    fixture.detectChanges();

    expect(component.resultado().rmEstimadoKg).toBe(57.5);
    const advertencia = fixture.nativeElement.querySelector('[data-testid="advertencia-precision"]');
    expect(advertencia?.textContent).toContain(MENSAJE_ADVERTENCIA_PRECISION_EPLEY);
  });

  it('muestra error y oculta la tabla cuando la carga es 0 o vacia (CA-010.3)', () => {
    component.form.patchValue({ cargaKg: 0, repeticiones: 6 });
    fixture.detectChanges();

    expect(component.resultado().rmEstimadoKg).toBe(0);
    expect(fixture.nativeElement.querySelector('[data-testid="error-validacion"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.targets-section')).toBeNull();
  });
});
