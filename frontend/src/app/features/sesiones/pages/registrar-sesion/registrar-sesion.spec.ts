import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import {
  PlanVigenteParaSesion,
  SesionRegistradaResponse,
} from '../../models/sesion.model';
import { SesionService } from '../../services/sesion.service';
import { RegistrarSesionPage } from './registrar-sesion';

const planMock: PlanVigenteParaSesion = {
  plan_id: 30,
  nombre: 'Hipertrofia 3 días',
  cantidad_dias: 3,
  dias: [
    {
      numero_dia: 1,
      ejercicios: [
        {
          ejercicio_id: 10,
          nombre: 'Press banca',
          series: 4,
          repeticiones: 8,
          carga_kg: 60,
        },
      ],
    },
  ],
};

const sesionMock: SesionRegistradaResponse = {
  id: 501,
  cliente_id: 7,
  plan_id: 30,
  dia_plan: 1,
  fecha: '2026-12-01T21:30:00.000Z',
  ejercicios: [
    { ejercicio_id: 10, series: 4, repeticiones: 8, carga_kg: 62.5 },
  ],
};

describe('RegistrarSesionPage (CU8)', () => {
  async function configurar(serviceMock: Partial<SesionService>) {
    await TestBed.configureTestingModule({
      imports: [RegistrarSesionPage],
      providers: [
        provideRouter([]),
        { provide: SesionService, useValue: serviceMock },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(RegistrarSesionPage);
    fixture.detectChanges();
    return { fixture, component: fixture.componentInstance };
  }

  it('carga el plan vigente y renderiza el formulario de registro', async () => {
    const obtenerPlanVigente = vi.fn().mockReturnValue(of(planMock));
    const { fixture } = await configurar({ obtenerPlanVigente });

    expect(obtenerPlanVigente).toHaveBeenCalledTimes(1);
    const html = fixture.nativeElement as HTMLElement;
    expect(html.textContent).toContain('Hipertrofia 3 días');
    expect(html.querySelector('app-formulario-sesion')).not.toBeNull();
  });

  it('muestra estado vacío sin formulario cuando el cliente no tiene plan asignado (E13)', async () => {
    const obtenerPlanVigente = vi.fn().mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: { message: 'No tenés un plan asignado.' },
          }),
      ),
    );
    const { fixture, component } = await configurar({ obtenerPlanVigente });

    expect(component.sinPlanAsignado()).toBe(true);
    const html = fixture.nativeElement as HTMLElement;
    expect(html.textContent).toContain('No tenés un plan asignado.');
    expect(html.querySelector('app-formulario-sesion')).toBeNull();
  });

  it('registra la sesión y muestra confirmación con resumen y opción para cargar otra (CA-008.8)', async () => {
    const obtenerPlanVigente = vi.fn().mockReturnValue(of(planMock));
    const registrarSesion = vi.fn().mockReturnValue(of(sesionMock));
    const { fixture, component } = await configurar({
      obtenerPlanVigente,
      registrarSesion,
    });

    component.onRegistrarSesion({
      dia_plan: 1,
      ejercicios: [
        { ejercicio_id: 10, series: 4, repeticiones: 8, carga_kg: 62.5 },
      ],
    });
    fixture.detectChanges();

    expect(registrarSesion).toHaveBeenCalledTimes(1);
    const html = fixture.nativeElement as HTMLElement;
    expect(html.textContent).toContain('¡Sesión registrada con éxito!');
    expect(html.textContent).toContain('Press banca');
    expect(html.textContent).toContain('62.5 kg');

    component.registrarOtra();
    fixture.detectChanges();
    expect(component.sesionRegistrada()).toBeNull();
    expect(html.querySelector('app-formulario-sesion')).not.toBeNull();
  });

  it('muestra el mensaje de error si el backend rechaza el registro', async () => {
    const obtenerPlanVigente = vi.fn().mockReturnValue(of(planMock));
    const registrarSesion = vi.fn().mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: { message: 'La carga debe ser un número mayor o igual a 0 kg.' },
          }),
      ),
    );
    const { fixture, component } = await configurar({
      obtenerPlanVigente,
      registrarSesion,
    });

    component.onRegistrarSesion({
      dia_plan: 1,
      ejercicios: [
        { ejercicio_id: 10, series: 4, repeticiones: 8, carga_kg: -1 },
      ],
    });
    fixture.detectChanges();

    expect(component.errorEnvio()).toBe(
      'La carga debe ser un número mayor o igual a 0 kg.',
    );
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'La carga debe ser un número mayor o igual a 0 kg.',
    );
  });
});
