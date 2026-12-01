import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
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

  it('should create and load initial grupos musculares', () => {
    expect(component).toBeTruthy();
    expect(component.gruposMusculares.length).toBe(2);
    expect(component.selectedGrupoId).toBe(1);
    expect(component.selectedGrupoNombre).toBe('PECHO');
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
});
