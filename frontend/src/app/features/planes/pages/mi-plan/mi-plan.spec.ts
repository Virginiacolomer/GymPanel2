import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuthStateService } from '../../../../core/services/auth-state.service';
import { CatalogoGrupoMuscular } from '../../../ejercicios/models/ejercicio.model';
import { EjercicioService } from '../../../ejercicios/services/ejercicio.service';
import { UserPlanResponse } from '../../models/plan.model';
import { PlanService } from '../../services/plan.service';
import { MiPlan } from './mi-plan';

const CATALOGO_MOCK: CatalogoGrupoMuscular[] = [
  {
    id: 1,
    nombre: 'PECHO',
    ejercicios: [
      {
        id: 101,
        nombre: 'PRESS DE BANCA',
        descripcion: 'Controlar la bajada hasta el pecho',
        imagenUrl: 'https://cdn.test/press.png',
      },
    ],
  },
  {
    id: 2,
    nombre: 'PIERNAS',
    ejercicios: [
      {
        id: 102,
        nombre: 'SENTADILLA',
        descripcion: 'Mantener espalda neutra',
        imagenUrl: 'https://cdn.test/sentadilla.png',
      },
    ],
  },
];

const PLAN_VIGENTE_RESPONSE: UserPlanResponse = {
  userId: 7,
  planEntrenamientoId: 33,
  plan: {
    id: 33,
    nombre: 'Hipertrofia 2 días',
    descripcion: 'Bloque inicial',
    cantidadDias: 2,
    ejercicios: [[101], [102]],
    ejerciciosVisibles: [[101], [102]],
    repeticiones: [['4x10 · Carga: 50 kg'], ['3x12 · Sin carga']],
    repeticionesVisibles: [['4x10 · Carga: 50 kg'], ['3x12 · Sin carga']],
    descripcionesDias: ['Tren superior', 'Tren inferior'],
  },
};

describe('MiPlan (HU-007 / CU7)', () => {
  let fixture: ComponentFixture<MiPlan>;
  let component: MiPlan;
  let planServiceMock: { getMyPlan: ReturnType<typeof vi.fn> };
  let ejercicioServiceMock: { getCatalogoGruposMusculares: ReturnType<typeof vi.fn> };
  let authStateMock: { getCurrentUser: ReturnType<typeof vi.fn> };

  function crearComponente(): void {
    fixture = TestBed.createComponent(MiPlan);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  beforeEach(async () => {
    planServiceMock = {
      getMyPlan: vi.fn().mockReturnValue(of(PLAN_VIGENTE_RESPONSE)),
    };
    ejercicioServiceMock = {
      getCatalogoGruposMusculares: vi.fn().mockReturnValue(of(CATALOGO_MOCK)),
    };
    authStateMock = {
      getCurrentUser: vi.fn().mockReturnValue({
        id: 7,
        nombre: 'Ana',
        apellido: 'López',
        rol: 'CLIENTE',
      }),
    };

    await TestBed.configureTestingModule({
      imports: [MiPlan],
      providers: [
        provideRouter([]),
        { provide: PlanService, useValue: planServiceMock },
        { provide: EjercicioService, useValue: ejercicioServiceMock },
        { provide: AuthStateService, useValue: authStateMock },
      ],
    }).compileComponents();
  });

  it('CA-007.1: muestra el Plan Vigente organizado por días con nombre, imagen, descripción opcional y prescripción', () => {
    crearComponente();

    expect(planServiceMock.getMyPlan).toHaveBeenCalledTimes(1);
    expect(ejercicioServiceMock.getCatalogoGruposMusculares).toHaveBeenCalledTimes(1);

    const textoDom = fixture.nativeElement.textContent as string;
    expect(component.hasPlan()).toBe(true);
    expect(textoDom).toContain('Hipertrofia 2 días');
    expect(textoDom).toContain('Día 1');
    expect(textoDom).toContain('Día 2');
    expect(textoDom).toContain('PRESS DE BANCA');
    expect(textoDom).toContain('Controlar la bajada hasta el pecho');
    expect(textoDom).toContain('4x10 · Carga: 50 kg');
    expect(textoDom).toContain('Prescripción (series, reps y Carga en kg)');

    const imagenes = fixture.nativeElement.querySelectorAll('img');
    expect(imagenes.length).toBeGreaterThan(0);
  });

  it('CA-007.2 (E13): muestra estado vacío controlado cuando el backend responde plan: null', () => {
    planServiceMock.getMyPlan.mockReturnValue(
      of({
        userId: 7,
        planEntrenamientoId: null,
        plan: null,
      } satisfies UserPlanResponse),
    );

    crearComponente();

    expect(component.hasPlan()).toBe(false);
    expect(component.sinPlanAsignado()).toBe(true);
    expect(component.errorMessage()).toBe('');
    expect(fixture.nativeElement.textContent).toContain(
      'Todavía no tenés un plan asignado por tu entrenador.',
    );
  });

  it('CA-007.2 (E13): muestra estado vacío controlado sin error cuando el backend responde 404 Not Found', () => {
    planServiceMock.getMyPlan.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 404,
            error: { error: 'El cliente no tiene un plan vigente asignado.' },
          }),
      ),
    );

    crearComponente();

    expect(component.hasPlan()).toBe(false);
    expect(component.sinPlanAsignado()).toBe(true);
    expect(component.errorMessage()).toBe('');
    expect(fixture.nativeElement.textContent).toContain(
      'Todavía no tenés un plan asignado por tu entrenador.',
    );
  });

  it('CA-007.3 (R1, E6): la consulta es estrictamente de solo lectura sin controles de edición ni eliminación', () => {
    crearComponente();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelectorAll('input').length).toBe(0);
    expect(host.querySelectorAll('select').length).toBe(0);
    expect(host.querySelectorAll('textarea').length).toBe(0);
    expect(host.querySelectorAll('.add-row-btn').length).toBe(0);
    expect(host.querySelectorAll('.remove-row-btn').length).toBe(0);
  });

  it('CA-007.4 / CA-007.5 (R8): ante 403 (cliente BAJA o acceso ajeno) muestra error literal y no renderiza plan', () => {
    planServiceMock.getMyPlan.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 403,
            error: { error: 'El cliente esta dado de baja.' },
          }),
      ),
    );

    crearComponente();

    expect(component.hasPlan()).toBe(false);
    expect(component.sinPlanAsignado()).toBe(false);
    expect(component.errorMessage()).toBe('El cliente esta dado de baja.');
    expect(fixture.nativeElement.textContent).toContain('El cliente esta dado de baja.');
    expect(fixture.nativeElement.querySelector('app-editor-semana')).toBeNull();
  });
});
