import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { CrearEjercicios } from './crear-ejercicios';
import {
  PlanEntrenamientoApiService,
  CatalogoGrupoMuscularResumen,
} from '../../core/services/plan-entrenamiento-api.service';

describe('CrearEjercicios', () => {
  let component: CrearEjercicios;
  let fixture: ComponentFixture<CrearEjercicios>;
  let apiServiceMock: Partial<PlanEntrenamientoApiService>;

  const mockGrupos = [
    { id: 1, nombre: 'PECHO', ejercicios: [] },
    { id: 2, nombre: 'ESPALDA', ejercicios: [] },
  ];

  beforeEach(async () => {
    apiServiceMock = {
      getCatalogoGruposMuscularesResumen: () => of(mockGrupos),
      getCatalogoGruposMusculares: () => of(mockGrupos),
      getEjerciciosByGrupoMuscularId: () => of([]),
      getGrupoMuscularById: () => of({ id: 1, nombre: 'PECHO', ejercicios: [] }),
      createGrupoMuscular: (req) => of({ id: 99, nombre: req.nombre, message: 'Creado' }),
      updateGrupoMuscular: (id, req) => of({ id, nombre: req.nombre, message: 'Actualizado' }),
      createEjercicio: (req) =>
        of({ id: 88, nombre: req.nombre, grupoMuscularId: req.grupoMuscularId, message: 'Creado' }),
      updateEjercicio: (id, req) =>
        of({ id, nombre: req.nombre ?? '', grupoMuscularId: 1, message: 'Actualizado' }),
      deleteEjercicio: (id) => of({ id, message: 'Eliminado' }),
      uploadEjercicioImagen: (id) =>
        of({ id, imagenUrl: 'https://example.com/img.jpg', message: 'Ok' }),
      listarCatalogo: () => of([]),
      registrarEjercicio: (req) =>
        of({
          id: 88,
          nombre: req.nombre,
          descripcion: req.descripcion ?? null,
          imagen: 'https://example.com/img.jpg',
          grupo_muscular_id: req.grupoMuscularId,
          message: 'Ejercicio registrado correctamente.',
        }),
      eliminarEjercicioCatalogo: (id) => of({ id, message: 'Ejercicio eliminado correctamente.' }),
    };

    await TestBed.configureTestingModule({
      imports: [CrearEjercicios],
      providers: [
        provideRouter([]),
        { provide: PlanEntrenamientoApiService, useValue: apiServiceMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CrearEjercicios);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and load initial grupos musculares y catalogo completo (CA-001.1)', () => {
    expect(component).toBeTruthy();
    expect(component.gruposMusculares.length).toBe(2);
    expect(component.selectedGrupoId).toBeNull();
    expect(component.selectedGrupoNombre).toBe('');
  });

  it('should update selectedGrupoId on grupo change', () => {
    component.onGrupoChange(2);
    expect(component.selectedGrupoId).toBe(2);
    expect(component.selectedGrupoNombre).toBe('ESPALDA');
  });

  it('should create grupo muscular through service', () => {
    component.createGrupoMuscular('PIERNAS');
    expect(component.grupoFeedbackType).toBe('success');
    expect(component.grupoFeedbackMessage).toContain('PIERNAS');
  });

  it('should prevent creating duplicate grupo muscular', () => {
    component.createGrupoMuscular('PECHO');
    expect(component.grupoFeedbackType).toBe('error');
    expect(component.grupoFeedbackMessage).toContain('ya existe');
  });

  it('should open and close grupo modal', () => {
    expect(component.isGrupoModalOpen).toBe(false);

    component.openCreateGrupoModal();
    expect(component.isGrupoModalOpen).toBe(true);
    expect(component.isEditingGrupoModal).toBe(false);

    component.openEditGrupoModal(mockGrupos[0]);
    expect(component.isGrupoModalOpen).toBe(true);
    expect(component.isEditingGrupoModal).toBe(true);
    expect(component.editingGrupoNombre).toBe('PECHO');

    component.closeGrupoModal();
    expect(component.isGrupoModalOpen).toBe(false);
  });

  it('should open and close ejercicio modal', () => {
    expect(component.isEjercicioModalOpen).toBe(false);

    component.openCreateEjercicioModal();
    expect(component.isEjercicioModalOpen).toBe(true);
    expect(component.isEditingEjercicioModal).toBe(false);

    component.openEditEjercicioModal({ id: 10, nombre: 'Press banca', imagenUrl: null });
    expect(component.isEjercicioModalOpen).toBe(true);
    expect(component.isEditingEjercicioModal).toBe(true);
    expect(component.editingEjercicioNombre).toBe('Press banca');

    component.closeEjercicioModal();
    expect(component.isEjercicioModalOpen).toBe(false);
  });

  it('should open, close and edit from detalle modal', () => {
    const dummyEj = { id: 10, nombre: 'Press banca', imagenUrl: null };
    expect(component.isDetalleModalOpen).toBe(false);
    expect(component.selectedEjercicioDetalle).toBeNull();

    component.openDetalleModal(dummyEj);
    expect(component.isDetalleModalOpen).toBe(true);
    expect(component.selectedEjercicioDetalle).toEqual(expect.objectContaining({ id: 10, nombre: 'Press banca' }));

    component.onEditFromDetalle(dummyEj);
    expect(component.isDetalleModalOpen).toBe(false);
    expect(component.isEjercicioModalOpen).toBe(true);
    expect(component.editingEjercicioId).toBe(10);

    component.closeEjercicioModal();
    expect(component.isDetalleModalOpen).toBe(true);
    component.closeDetalleModal();
    expect(component.isDetalleModalOpen).toBe(false);
    expect(component.selectedEjercicioDetalle).toBeNull();
  });
  it('CA-001.2: consulta GET /ejercicios al buscar por nombre y actualiza ejerciciosVisibles', () => {
    vi.useFakeTimers();
    const resultados = [
      { id: 50, nombre: 'PRESS MILITAR', descripcion: 'Hombros', imagenUrl: null, grupoMuscularId: 3 },
    ];
    apiServiceMock.listarCatalogo = vi.fn(() => of(resultados));

    component.onCatalogoSearchChange('press');
    vi.advanceTimersByTime(300);

    expect(apiServiceMock.listarCatalogo).toHaveBeenCalledWith('press');
    expect(component.ejerciciosVisibles).toEqual(resultados);

    component.onCatalogoSearchChange('');
    expect(component.catalogoBusquedaResultados).toBeNull();
    vi.useRealTimers();
  });
  it('sincroniza catalogoBusquedaResultados al eliminar o editar un ejercicio con busqueda activa', () => {
    vi.useFakeTimers();
    const pressMilitar = {
      id: 50,
      nombre: 'PRESS MILITAR',
      descripcion: 'Hombros',
      imagenUrl: null,
      grupoMuscularId: 1,
    };
    const pressBanca = {
      id: 51,
      nombre: 'PRESS DE BANCA',
      descripcion: 'Pecho',
      imagenUrl: null,
      grupoMuscularId: 1,
    };
    apiServiceMock.listarCatalogo = vi.fn(() => of([pressMilitar, pressBanca]));

    component.onCatalogoSearchChange('press');
    vi.advanceTimersByTime(300);
    expect(component.ejerciciosVisibles.map((e) => e.id)).toEqual([50, 51]);

    // Editar con busqueda activa actualiza resultados
    apiServiceMock.updateEjercicio = () =>
      of({ id: 50, nombre: 'PRESS MILITAR CON BARRA', grupoMuscularId: 1, message: 'Actualizado' });
    component.saveEditEjercicioComplete({
      id: 50,
      nombre: 'Press militar con barra',
      grupoMuscularId: 1,
      imagenFile: null,
      descripcion: 'Hombros con barra',
      equipamiento: '',
      tecnica: '',
    });
    expect(component.catalogoBusquedaResultados?.find((e) => e.id === 50)?.nombre).toBe(
      'PRESS MILITAR CON BARRA',
    );

    // Eliminar con busqueda activa quita el ejercicio inmediatamente
    component.removeEjercicio(pressBanca);
    expect(component.catalogoBusquedaResultados?.some((e) => e.id === 51)).toBe(false);
    vi.useRealTimers();
  });

  it('muestra mensaje de error si falla la busqueda y permite rebuscar el mismo termino tras cambiar de grupo', () => {
    vi.useFakeTimers();
    apiServiceMock.listarCatalogo = vi.fn(() =>
      throwError(() => ({ error: { message: 'Error de red' } })),
    );

    component.onCatalogoSearchChange('press');
    vi.advanceTimersByTime(300);

    expect(component.statusType).toBe('error');
    expect(component.statusMessage).toContain('Error de red');

    // Cambiar de grupo y volver a buscar "press" vuelve a consultar (sin bloqueo por distinctUntilChanged)
    component.onGrupoChange(2);
    const resultados = [{ id: 60, nombre: 'PRESS INCLINADO', imagenUrl: null, grupoMuscularId: 1 }];
    apiServiceMock.listarCatalogo = vi.fn(() => of(resultados));

    component.onCatalogoSearchChange('press');
    vi.advanceTimersByTime(300);

    expect(apiServiceMock.listarCatalogo).toHaveBeenCalledWith('press');
    expect(component.ejerciciosVisibles).toEqual(resultados);
    vi.useRealTimers();
  });

  it('CA-002.2 (E14): rechaza crear ejercicio completo si falta la imagen', () => {
    component.createEjercicioComplete({
      nombre: 'Remo con barra',
      grupoMuscularId: 1,
      imagenFile: null,
      descripcion: 'Espalda',
      equipamiento: '',
      tecnica: '',
    });

    expect(component.ejercicioFeedbackType).toBe('error');
    expect(component.ejercicioFeedbackMessage).toBe('El ejercicio necesita una imagen');
  });

  it('CA-002.5: revierte la lista y muestra el error si el backend rechaza eliminar por estar en uso (409)', () => {
    const sentadilla = { id: 7, nombre: 'SENTADILLA', imagenUrl: null };
    component.selectedEjercicios = [sentadilla];
    apiServiceMock.eliminarEjercicioCatalogo = () =>
      throwError(() => ({
        status: 409,
        error: { message: 'El ejercicio esta en uso y no se puede eliminar.' },
      }));

    component.removeEjercicio(sentadilla);

    expect(component.selectedEjercicios).toEqual([sentadilla]);
    expect(component.statusType).toBe('error');
    expect(component.statusMessage).toContain('en uso');
  });
});
