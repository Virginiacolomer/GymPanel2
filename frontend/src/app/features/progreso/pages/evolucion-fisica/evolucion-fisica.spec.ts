import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { AuthStateService, CurrentUser } from '../../../../core/services/auth-state.service';
import {
  EvolucionFisicaResponse,
  MENSAJE_EVOLUCION_OPCIONAL,
} from '../../models/evaluacion-fisica.model';
import { ProgresoService } from '../../services/progreso.service';
import { EvolucionFisicaPage } from './evolucion-fisica';

describe('EvolucionFisicaPage (CU11)', () => {
  const evolucionVacia: EvolucionFisicaResponse = {
    evaluaciones: [],
    resumen_evolucion: {
      total_registros: 0,
      peso_actual_kg: null,
      delta_peso_desde_inicio_kg: null,
      delta_peso_ultimo_cambio_kg: null,
      cintura_actual_cm: null,
      delta_cintura_desde_inicio_cm: null,
      masa_magra_actual_kg: null,
      delta_masa_magra_desde_inicio_kg: null,
    },
  };

  function configurar(respuestaInicial: EvolucionFisicaResponse = evolucionVacia) {
    const userSignal = signal<CurrentUser | null>({
      id: '7',
      email: 'cliente@gympanel.com',
      role: 'CLIENTE',
    });
    const authStateMock = {
      currentUser: userSignal.asReadonly(),
      getCurrentUser: () => userSignal(),
    };
    const progresoServiceMock = {
      obtenerEvolucion: vi.fn().mockReturnValue(of(respuestaInicial)),
      registrarEvaluacion: vi.fn().mockReturnValue(
        of({
          id: 1,
          cliente_id: 7,
          fecha: '2026-11-20T18:00:00.000Z',
          peso_corporal_kg: 76.8,
          cintura_cm: 82,
          masa_magra_kg: null,
          notas: null,
        }),
      ),
    };

    TestBed.configureTestingModule({
      imports: [EvolucionFisicaPage],
      providers: [
        provideRouter([]),
        { provide: AuthStateService, useValue: authStateMock },
        { provide: ProgresoService, useValue: progresoServiceMock },
      ],
    });

    const fixture: ComponentFixture<EvolucionFisicaPage> =
      TestBed.createComponent(EvolucionFisicaPage);
    fixture.detectChanges();

    return { fixture, component: fixture.componentInstance, progresoServiceMock };
  }

  it('muestra mensaje opcional amigable cuando el cliente aun no cargo mediciones', () => {
    const { fixture } = configurar(evolucionVacia);

    const vacia = fixture.nativeElement.querySelector('[data-testid="evolucion-vacia"]');
    expect(vacia?.textContent).toContain(MENSAJE_EVOLUCION_OPCIONAL);
  });

  it('registra una medicion valida y recarga la evolucion', () => {
    const { fixture, component, progresoServiceMock } = configurar(evolucionVacia);

    component.form.patchValue({
      pesoCorporalKg: 76.8,
      cinturaCm: 82,
      notas: '  Me siento bien  ',
    });
    component.registrar();
    fixture.detectChanges();

    expect(progresoServiceMock.registrarEvaluacion).toHaveBeenCalledWith(7, {
      peso_corporal_kg: 76.8,
      cintura_cm: 82,
      masa_magra_kg: null,
      notas: 'Me siento bien',
    });
    expect(fixture.nativeElement.querySelector('[data-testid="exito-evolucion"]')).not.toBeNull();
    expect(progresoServiceMock.obtenerEvolucion).toHaveBeenCalledTimes(2);
  });

  it('bloquea el envio si el peso corporal esta vacio o es <= 0', () => {
    const { fixture, component, progresoServiceMock } = configurar(evolucionVacia);

    component.form.patchValue({ pesoCorporalKg: 0 });
    component.registrar();
    fixture.detectChanges();

    expect(progresoServiceMock.registrarEvaluacion).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('[data-testid="error-evolucion"]')).not.toBeNull();
  });

  it('muestra literal el error del backend si la peticion falla (ej. cliente dado de baja)', () => {
    const { fixture, component, progresoServiceMock } = configurar(evolucionVacia);

    progresoServiceMock.registrarEvaluacion.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 403,
            error: { message: 'El cliente está dado de baja' },
          }),
      ),
    );

    component.form.patchValue({ pesoCorporalKg: 75 });
    component.registrar();
    fixture.detectChanges();

    const error = fixture.nativeElement.querySelector('[data-testid="error-evolucion"]');
    expect(error?.textContent).toContain('El cliente está dado de baja');
  });
});
