import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import {
  crearFormularioDatosPersonales,
  FormularioDatosPersonalesComponent,
} from './formulario-datos-personales';

describe('HU-004 / HU-005: FormularioDatosPersonalesComponent', () => {
  let fixture: ComponentFixture<FormularioDatosPersonalesComponent>;
  let component: FormularioDatosPersonalesComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FormularioDatosPersonalesComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(FormularioDatosPersonalesComponent);
    component = fixture.componentInstance;
  });

  describe('HU-004: crearFormularioDatosPersonales(true) y selector de días por semana', () => {
    it('incluye el control obligatorio diasSemana cuando incluirDiasSemana es true', () => {
      const form = crearFormularioDatosPersonales(true);

      expect(form.controls.diasSemana).toBeDefined();
      expect(form.controls.diasSemana?.valid).toBe(false);

      form.controls.diasSemana?.setValue(3);
      expect(form.controls.diasSemana?.valid).toBe(true);
    });

    it('muestra el selector de días por semana en el DOM cuando mostrarDiasSemana es true', () => {
      const form = crearFormularioDatosPersonales(true);
      fixture.componentRef.setInput('form', form);
      fixture.componentRef.setInput('titulo', 'Crear cuenta');
      fixture.componentRef.setInput('idPrefix', 'register');
      fixture.componentRef.setInput('mostrarDiasSemana', true);
      fixture.detectChanges();

      const select = fixture.nativeElement.querySelector('#register-dias-semana');
      expect(select).not.toBeNull();
    });
  });

  describe('HU-005: crearFormularioDatosPersonales(false) y comportamiento presentacional', () => {
    it('no incluye el control diasSemana cuando incluirDiasSemana es false', () => {
      const form = crearFormularioDatosPersonales(false);

      expect(form.controls.diasSemana).toBeUndefined();
      expect(Object.keys(form.controls)).toEqual([
        'email',
        'nombre',
        'apellido',
        'dni',
        'password',
        'passwordConfirm',
      ]);
    });

    it('oculta el selector de días por semana cuando mostrarDiasSemana es false', () => {
      const form = crearFormularioDatosPersonales();
      fixture.componentRef.setInput('form', form);
      fixture.componentRef.setInput('titulo', 'Alta de entrenador');
      fixture.componentRef.setInput('idPrefix', 'entrenador');
      fixture.componentRef.setInput('mostrarDiasSemana', false);
      fixture.detectChanges();

      const select = fixture.nativeElement.querySelector('#entrenador-dias-semana');
      expect(select).toBeNull();
    });

    it('renderiza título, estado de carga, feedback y emite enviar al hacer submit (HU-004 / HU-005)', () => {
      const form = crearFormularioDatosPersonales();
      fixture.componentRef.setInput('form', form);
      fixture.componentRef.setInput('titulo', 'Alta de entrenador');
      fixture.componentRef.setInput('submitLabel', 'Registrar');
      fixture.componentRef.setInput('loadingLabel', 'Registrando...');
      fixture.componentRef.setInput('loading', false);
      fixture.componentRef.setInput('errorMessage', 'Error de validación');
      fixture.componentRef.setInput('successMessage', 'Registro exitoso');
      fixture.detectChanges();

      const el = fixture.nativeElement as HTMLElement;
      expect(el.querySelector('h1')?.textContent).toContain('Alta de entrenador');
      expect(el.querySelector('.feedback-error')?.textContent).toContain('Error de validación');
      expect(el.querySelector('.feedback-success')?.textContent).toContain('Registro exitoso');

      const submitSpy = vi.fn();
      component.enviar.subscribe(submitSpy);

      const formEl = el.querySelector('form') as HTMLFormElement;
      formEl.dispatchEvent(new Event('submit'));
      expect(submitSpy).toHaveBeenCalledTimes(1);

      fixture.componentRef.setInput('loading', true);
      fixture.detectChanges();
      const button = el.querySelector('button[type="submit"]') as HTMLButtonElement;
      expect(button.disabled).toBe(true);
      expect(button.textContent?.trim()).toBe('Registrando...');
    });
  });
});
