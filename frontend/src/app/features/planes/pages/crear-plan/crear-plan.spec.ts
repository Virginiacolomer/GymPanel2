import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { CatalogoEjercicio } from '../../../ejercicios/models/ejercicio.model';
import { EjercicioService } from '../../../ejercicios/services/ejercicio.service';
import { ClienteItem } from '../../../usuarios/models/usuario.model';
import { UsuarioService } from '../../../usuarios/services/usuario.service';
import { FormularioPlanCu6Component } from '../../components/formulario-plan-cu6/formulario-plan-cu6';
import {
  PlanCreadoYAsignadoResponse,
  PlanEntrenamientoResponse,
  UserPlanResponse,
} from '../../models/plan.model';
import { PlanService } from '../../services/plan.service';
import { CrearPlan } from './crear-plan';

const CLIENTES_MOCK: ClienteItem[] = [
  {
    id: 10,
    nombre: 'Lucía',
    apellido: 'Pérez',
    dni: '30111222',
    email: 'lucia@gym.test',
    estado: 'activo',
    dias_semana: 3,
  },
  {
    id: 11,
    nombre: 'Martín',
    apellido: 'Gómez',
    dni: '31222333',
    email: 'martin@gym.test',
    estado: 'activo',
    dias_semana: 5,
  },
  {
    id: 12,
    nombre: 'Carlos',
    apellido: 'Baja',
    dni: '32333444',
    email: 'carlos@gym.test',
    estado: 'baja',
    dias_semana: 3,
  },
  {
    id: 13,
    nombre: 'Sofía',
    apellido: 'SinDias',
    dni: '33444555',
    email: 'sofia@gym.test',
    estado: 'activo',
    dias_semana: null,
  },
];

const EJERCICIOS_MOCK: CatalogoEjercicio[] = [
  {
    id: 101,
    nombre: 'PRESS DE BANCA',
    descripcion: 'Empuje horizontal',
    imagenUrl: 'https://cdn.test/press.png',
    grupoMuscularId: 1,
  },
  {
    id: 102,
    nombre: 'SENTADILLA',
    descripcion: 'Pierna completa',
    imagenUrl: 'https://cdn.test/sentadilla.png',
    grupoMuscularId: 2,
  },
  {
    id: 103,
    nombre: 'REMO CON BARRA',
    descripcion: 'Tracción horizontal',
    imagenUrl: null,
    grupoMuscularId: 3,
  },
];

describe('CrearPlan (HU-006 / CU6)', () => {
  let fixture: ComponentFixture<CrearPlan>;
  let component: CrearPlan;
  let planServiceMock: {
    getPlanByUserId: ReturnType<typeof vi.fn>;
    crearYAsignarPlan: ReturnType<typeof vi.fn>;
  };
  let usuarioServiceMock: {
    getClientes: ReturnType<typeof vi.fn>;
  };
  let ejercicioServiceMock: {
    listarCatalogo: ReturnType<typeof vi.fn>;
  };

  function getFormulario(): FormularioPlanCu6Component {
    return fixture.debugElement.query(By.directive(FormularioPlanCu6Component))
      .componentInstance as FormularioPlanCu6Component;
  }

  beforeEach(async () => {
    planServiceMock = {
      getPlanByUserId: vi.fn().mockReturnValue(
        of({
          userId: 10,
          planEntrenamientoId: null,
          plan: null,
        } satisfies UserPlanResponse),
      ),
      crearYAsignarPlan: vi.fn().mockReturnValue(
        of({
          id: 50,
          cliente_id: 10,
          nombre: 'Fuerza 3 días',
          descripcion: 'Progresión lineal',
          estado: 'VIGENTE',
          dias: [
            {
              numero_dia: 1,
              ejercicios: [{ ejercicio_id: 101, series: 4, repeticiones: 8, carga_kg: 60 }],
            },
          ],
        } satisfies PlanCreadoYAsignadoResponse),
      ),
    };

    usuarioServiceMock = {
      getClientes: vi.fn().mockReturnValue(of(CLIENTES_MOCK)),
    };

    ejercicioServiceMock = {
      listarCatalogo: vi.fn().mockReturnValue(of(EJERCICIOS_MOCK)),
    };

    await TestBed.configureTestingModule({
      imports: [CrearPlan],
      providers: [
        provideRouter([]),
        { provide: PlanService, useValue: planServiceMock },
        { provide: UsuarioService, useValue: usuarioServiceMock },
        { provide: EjercicioService, useValue: ejercicioServiceMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CrearPlan);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('CA-006.6: solicita solo clientes en estado ACTIVO y filtra cualquier cliente dado de BAJA', () => {
    expect(usuarioServiceMock.getClientes).toHaveBeenCalledWith('activo');
    expect(ejercicioServiceMock.listarCatalogo).toHaveBeenCalled();

    const idsActivos = component.clientesActivos().map((c) => c.id);
    expect(idsActivos).toEqual([10, 11, 13]);
    expect(idsActivos).not.toContain(12);

    const textoDom = fixture.nativeElement.textContent as string;
    expect(textoDom).toContain('Lucía Pérez (3 días/semana)');
    expect(textoDom).not.toContain('Carlos Baja');
  });

  it('CA-006.1: crea y asigna un plan en estado VIGENTE usando lenguaje ubicuo Carga (kg) y contrato snake_case', () => {
    const formComp = getFormulario();
    expect(fixture.nativeElement.textContent).toContain('Carga (kg)');

    formComp.onClienteChange('10');
    formComp.form.controls.nombre.setValue('Fuerza 3 días');
    formComp.form.controls.descripcion.setValue('Progresión lineal');
    const fila0 = formComp.ejerciciosDeDia(0).at(0);
    fila0.controls.ejercicio_id.setValue(101);
    fila0.controls.series.setValue(4);
    fila0.controls.repeticiones.setValue(8);
    fila0.controls.carga_kg.setValue(60);

    fixture.detectChanges();
    formComp.solicitarEnvio();
    fixture.detectChanges();

    expect(planServiceMock.crearYAsignarPlan).toHaveBeenCalledWith({
      cliente_id: 10,
      nombre: 'Fuerza 3 días',
      descripcion: 'Progresión lineal',
      dias: [
        {
          numero_dia: 1,
          ejercicios: [{ ejercicio_id: 101, series: 4, repeticiones: 8, carga_kg: 60 }],
        },
      ],
    });

    const textoResultado = fixture.nativeElement.textContent as string;
    expect(textoResultado).toContain('VIGENTE');
    expect(textoResultado).toContain('Fuerza 3 días');
    expect(textoResultado).toContain('PRESS DE BANCA');
    expect(textoResultado).toContain('Carga: 60 kg');
  });

  it('CA-006.2 (R10, E16): advierte y requiere confirmación explícita antes de reemplazar un Plan Vigente', () => {
    const planExistente: PlanEntrenamientoResponse = {
      id: 21,
      nombre: 'Plan Anterior Marzo',
      cantidadDias: 3,
      ejercicios: [[101]],
      ejerciciosVisibles: [[101]],
      repeticiones: [['3x10']],
      repeticionesVisibles: [['3x10']],
    };
    planServiceMock.getPlanByUserId.mockReturnValue(
      of({
        userId: 10,
        planEntrenamientoId: 21,
        plan: planExistente,
      } satisfies UserPlanResponse),
    );

    const formComp = getFormulario();
    formComp.onClienteChange('10');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Plan Anterior Marzo');
    expect(fixture.nativeElement.textContent).toContain('REEMPLAZADO');

    formComp.form.controls.nombre.setValue('Plan Abril');
    formComp.ejerciciosDeDia(0).at(0).controls.ejercicio_id.setValue(102);

    // Primer envío: abre confirmación y NO llama aún al backend
    formComp.solicitarEnvio();
    fixture.detectChanges();

    expect(formComp.esperandoConfirmacionReemplazo()).toBe(true);
    expect(planServiceMock.crearYAsignarPlan).not.toHaveBeenCalled();

    // Confirmación explícita: ahora sí envía al backend
    formComp.confirmarReemplazo();
    fixture.detectChanges();

    expect(planServiceMock.crearYAsignarPlan).toHaveBeenCalledTimes(1);
    expect(component.planCreado()?.estado).toBe('VIGENTE');
  });

  it('CA-006.3 (R4, E3): limita dinámicamente los días según dias_semana del cliente y recorta al cambiar a menor tope', () => {
    const formComp = getFormulario();

    // Selecciona cliente de 5 días y agrega hasta 5 días
    formComp.onClienteChange('11');
    fixture.detectChanges();
    expect(formComp.maxDiasPermitidos()).toBe(5);

    formComp.agregarDia();
    formComp.agregarDia();
    formComp.agregarDia();
    formComp.agregarDia();
    expect(formComp.diasArray.length).toBe(5);

    // No permite agregar un 6to día
    formComp.agregarDia();
    expect(formComp.diasArray.length).toBe(5);

    // Al cambiar a cliente de 3 días, recorta automáticamente y muestra aviso
    formComp.onClienteChange('10');
    fixture.detectChanges();

    expect(formComp.maxDiasPermitidos()).toBe(3);
    expect(formComp.diasArray.length).toBe(3);
    expect(formComp.avisoRecorteDias()).toContain('3 días por semana');
  });

  it('CA-006.3 (DT-16): informa cuando el cliente activo no tiene dias_semana cargados sin imponer un tope fijo de 5 días', () => {
    const formComp = getFormulario();

    formComp.onClienteChange('13');
    fixture.detectChanges();

    expect(formComp.clienteSinDiasCargados()).toBe(true);
    expect(formComp.limiteDiasCliente()).toBeNull();
    expect(fixture.nativeElement.textContent).toContain(
      'Este cliente no tiene días por semana cargados',
    );
    expect(fixture.nativeElement.textContent).not.toContain('1 / 5 días');

    // No bloquea en 5 días si el cliente no tiene tope cargado (hasta 7 días de la semana)
    for (let i = 0; i < 5; i += 1) {
      formComp.agregarDia();
    }
    expect(formComp.diasArray.length).toBe(6);
  });

  it('CA-006.4 (R6, E5): evita duplicar ejercicios entre días filtrando opciones disponibles', () => {
    const formComp = getFormulario();
    formComp.onClienteChange('10');
    formComp.agregarDia();

    // Día 1 selecciona PRESS DE BANCA (101)
    formComp.ejerciciosDeDia(0).at(0).controls.ejercicio_id.setValue(101);
    formComp.onEjercicioChange();
    fixture.detectChanges();

    const disponiblesDia2 = formComp.ejerciciosDisponiblesPara(1, 0).map((e) => e.id);
    expect(disponiblesDia2).not.toContain(101);
    expect(disponiblesDia2).toEqual([102, 103]);

    // En Día 1 sigue visible su propia selección
    const disponiblesDia1 = formComp.ejerciciosDisponiblesPara(0, 0).map((e) => e.id);
    expect(disponiblesDia1).toContain(101);
  });

  it('CA-006.7: bloquea envío con series <= 0, repeticiones no enteras o carga negativa', () => {
    const formComp = getFormulario();
    formComp.onClienteChange('10');
    formComp.form.controls.nombre.setValue('Plan inválido');

    const fila = formComp.ejerciciosDeDia(0).at(0);
    fila.controls.ejercicio_id.setValue(101);
    fila.controls.series.setValue(0);
    fila.controls.repeticiones.setValue(8.5);
    fila.controls.carga_kg.setValue(-5);

    formComp.solicitarEnvio();
    fixture.detectChanges();

    expect(fila.controls.series.invalid).toBe(true);
    expect(fila.controls.repeticiones.invalid).toBe(true);
    expect(fila.controls.carga_kg.invalid).toBe(true);
    expect(planServiceMock.crearYAsignarPlan).not.toHaveBeenCalled();
  });

  it('CA-006.5 / Paso 12: muestra literalmente el error 403 o 422 devuelto por el backend sin perder los datos del formulario', () => {
    planServiceMock.crearYAsignarPlan.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 403,
            error: { error: 'No tenés permiso para crear planes.' },
          }),
      ),
    );

    const formComp = getFormulario();
    formComp.onClienteChange('10');
    formComp.form.controls.nombre.setValue('Plan Fuerza');
    formComp.ejerciciosDeDia(0).at(0).controls.ejercicio_id.setValue(101);

    formComp.solicitarEnvio();
    fixture.detectChanges();

    expect(component.errorEnvio()).toBe('No tenés permiso para crear planes.');
    expect(fixture.nativeElement.textContent).toContain('No tenés permiso para crear planes.');
    // El formulario conserva los datos ingresados para que el usuario pueda corregir
    expect(formComp.form.controls.nombre.value).toBe('Plan Fuerza');
  });
});
