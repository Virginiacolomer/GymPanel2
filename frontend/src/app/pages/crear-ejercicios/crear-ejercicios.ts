import {
  ChangeDetectorRef,
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  ViewChild,
  inject,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import {
  Subject,
  catchError,
  debounceTime,
  finalize,
  map,
  of,
  switchMap,
  timeout,
} from 'rxjs';
import { PageHeaderCompactComponent } from '../../shared/page-header-compact/page-header-compact';
import { PageBgComponent } from '../../shared/page-bg/page-bg';
import {
  CatalogoEjercicio,
  CatalogoGrupoMuscularResumen,
  PlanEntrenamientoApiService,
  CreateGrupoMuscularResponse,
  CreateEjercicioResponse,
  UpdateGrupoMuscularResponse,
  UpdateEjercicioResponse,
  DeleteEjercicioResponse,
  UploadEjercicioImagenResponse,
  RegistrarEjercicioResponse
} from '../../core/services/plan-entrenamiento-api.service';
import { GruposMuscularesPanelComponent } from './components/grupos-musculares-panel/grupos-musculares-panel';
import { EjerciciosListComponent } from './components/ejercicios-list/ejercicios-list';
import { GrupoModalComponent } from './components/grupo-modal/grupo-modal';
import { EjercicioModalComponent, SaveEjercicioEvent } from './components/ejercicio-modal/ejercicio-modal';
import { EjercicioMetaStorageService } from './services/ejercicio-meta-storage.service';
import { EjercicioDetalleModalComponent } from './components/ejercicio-detalle-modal/ejercicio-detalle-modal';

const MAX_IMAGEN_SIZE_BYTES = 5 * 1024 * 1024;

@Component({
  selector: 'app-crear-ejercicios',
  standalone: true,
  imports: [
    CommonModule,
    PageHeaderCompactComponent,
    PageBgComponent,
    GruposMuscularesPanelComponent,
    EjerciciosListComponent,
    GrupoModalComponent,
    EjercicioModalComponent,
    EjercicioDetalleModalComponent,
  ],
  templateUrl: './crear-ejercicios.html',
  styleUrl: './crear-ejercicios.css',
})
export class CrearEjercicios implements OnInit {
  @ViewChild('imagenFileInput') imagenFileInputRef!: ElementRef<HTMLInputElement>;

  private readonly destroyRef = inject(DestroyRef);
  private readonly catalogoSearch$ = new Subject<string>();
  private readonly planEntrenamientoApiService = inject(PlanEntrenamientoApiService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly ejercicioMetaStorageService = inject(EjercicioMetaStorageService);
  private readonly ejerciciosPorGrupoCache = new Map<number, CatalogoEjercicio[]>();
  private readonly requestTimeoutMs = 10000;

  private statusTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private createEjercicioUnlockTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private createGrupoUnlockTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private updateEjercicioUnlockTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private updateGrupoUnlockTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private deleteEjercicioUnlockTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private recentlyUploadedTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private imagenUploadTargetEjercicioId: number | null = null;

  gruposMusculares: CatalogoGrupoMuscularResumen[] = [];
  selectedGrupoId: number | null = null;
  selectedEjercicios: CatalogoEjercicio[] = [];
  catalogoCompletoEjercicios: CatalogoEjercicio[] = [];
  catalogoBusquedaResultados: CatalogoEjercicio[] | null = null;
  terminoBusquedaActual = '';

  get gruposNombresMapa(): Record<number, string> {
    const mapa: Record<number, string> = {};
    for (const grupo of this.gruposMusculares) {
      mapa[grupo.id] = grupo.nombre;
    }
    return mapa;
  }

  get ejerciciosVisibles(): CatalogoEjercicio[] {
    if (this.catalogoBusquedaResultados !== null) {
      return this.catalogoBusquedaResultados;
    }
    if (this.selectedGrupoId === null) {
      return this.catalogoCompletoEjercicios;
    }
    return this.selectedEjercicios;
  }

  isLoadingGrupos = false;
  isLoadingGrupoDetalle = false;
  hasLoadedGrupoDetalle = false;
  isCreatingGrupo = false;
  isCreatingEjercicio = false;
  isUpdatingGrupo = false;
  isUpdatingEjercicio = false;
  isDeletingEjercicio = false;
  pendingEditEjercicioId: number | null = null;
  pendingDeleteEjercicioId: number | null = null;
  loadingError = false;

  isUploadingImagenEjercicioId: number | null = null;
  recentlyUploadedImagenEjercicioId: number | null = null;

  statusMessage = '';
  statusType: 'success' | 'error' | 'info' = 'info';
  grupoFeedbackMessage = '';
  grupoFeedbackType: 'success' | 'error' | 'info' = 'info';
  ejercicioFeedbackMessage = '';
  ejercicioFeedbackType: 'success' | 'error' | 'info' = 'info';

  isGrupoModalOpen = false;
  isEditingGrupoModal = false;
  editingGrupoNombre = '';
  editingGrupoId: number | null = null;

  isEjercicioModalOpen = false;
  isEditingEjercicioModal = false;
  editingEjercicioId: number | null = null;
  editingEjercicioNombre = '';
  editingEjercicioData: Partial<CatalogoEjercicio> | null = null;
  private wasEditingFromDetalle = false;

  get detalleGrupoNombre(): string {
    if (this.selectedEjercicioDetalle?.grupoMuscularId) {
      const found = this.gruposMusculares.find((g) => g.id === this.selectedEjercicioDetalle!.grupoMuscularId);
      if (found) return found.nombre;
    }
    return this.selectedGrupoNombre;
  }

  isDetalleModalOpen = false;
  selectedEjercicioDetalle: CatalogoEjercicio | null = null;

  get selectedGrupoNombre(): string {
    if (!this.selectedGrupoId) {
      return '';
    }
    const found = this.gruposMusculares.find((g) => g.id === this.selectedGrupoId);
    return found?.nombre ?? '';
  }

  ngOnInit(): void {
    this.catalogoSearch$
      .pipe(
        map((termino) => termino.trim()),
        debounceTime(250),
        switchMap((termino) => {
          if (!termino) {
            return of(null);
          }
          return this.planEntrenamientoApiService.listarCatalogo(termino).pipe(
            timeout(this.requestTimeoutMs),
            catchError((err) => {
              console.warn('Error al buscar en el catalogo de ejercicios:', err);
              this.setStatus(
                this.getErrorMessage(err, 'No se pudo buscar en el catálogo de ejercicios.'),
                'error',
              );
              return of(null);
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((resultados) => {
        this.catalogoBusquedaResultados = resultados
          ? this.enriquecerCatalogoApi(resultados)
          : null;
        this.cdr.detectChanges();
      });

    this.loadCatalogoCompleto();
    this.loadGruposMusculares();
  }

  private enriquecerCatalogoApi(items: CatalogoEjercicio[]): CatalogoEjercicio[] {
    return items.map((ej) => ({
      ...this.ejercicioMetaStorageService.enrichEjercicio(ej, ej.grupoMuscularId),
      descripcion: ej.descripcion ?? this.ejercicioMetaStorageService.getMeta(ej.id)?.descripcion,
    }));
  }

  loadCatalogoCompleto(): void {
    this.isLoadingGrupoDetalle = true;
    this.cdr.detectChanges();

    this.planEntrenamientoApiService
      .listarCatalogo()
      .pipe(
        timeout(this.requestTimeoutMs),
        finalize(() => {
          this.isLoadingGrupoDetalle = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (ejercicios) => {
          this.catalogoCompletoEjercicios = this.enriquecerCatalogoApi(ejercicios);
          this.hasLoadedGrupoDetalle = true;
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.setStatus(
            this.getErrorMessage(err, 'No se pudo cargar el catálogo de ejercicios.'),
            'error',
          );
          console.error('Error al cargar catalogo completo:', err);
          this.cdr.detectChanges();
        },
      });
  }

  private clearEjercicioActionFlags(): void {
    this.isUpdatingEjercicio = false;
    this.isDeletingEjercicio = false;
    this.pendingEditEjercicioId = null;
    this.pendingDeleteEjercicioId = null;

    if (this.updateEjercicioUnlockTimeoutId) {
      clearTimeout(this.updateEjercicioUnlockTimeoutId);
      this.updateEjercicioUnlockTimeoutId = null;
    }

    if (this.deleteEjercicioUnlockTimeoutId) {
      clearTimeout(this.deleteEjercicioUnlockTimeoutId);
      this.deleteEjercicioUnlockTimeoutId = null;
    }
  }

  loadGruposMusculares(): void {
    this.isLoadingGrupos = true;
    this.loadingError = false;
    this.cdr.detectChanges();

    this.planEntrenamientoApiService
      .getCatalogoGruposMusculares()
      .pipe(
        timeout(this.requestTimeoutMs),
        catchError((errFull) => {
          console.warn('Fallo o timeout en grupos completos. Se usa fallback a resumen:', errFull);
          return this.planEntrenamientoApiService.getCatalogoGruposMuscularesResumen().pipe(
            timeout(this.requestTimeoutMs),
            map((gruposResumen) =>
              gruposResumen.map((grupo) => ({
                id: grupo.id,
                nombre: grupo.nombre,
                ejercicios: [],
              })),
            ),
          );
        }),
        finalize(() => {
          this.isLoadingGrupos = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (grupos) => {
          this.clearEjercicioActionFlags();
          this.loadingError = false;

          this.gruposMusculares = grupos.map((g) => {
            if (Array.isArray(g.ejercicios) && g.ejercicios.length > 0) {
              this.ejerciciosPorGrupoCache.set(g.id, g.ejercicios);
            }
            return { id: g.id, nombre: g.nombre };
          });

          if (
            this.selectedGrupoId !== null &&
            !this.gruposMusculares.some((grupo) => grupo.id === this.selectedGrupoId)
          ) {
            this.selectedGrupoId = null;
          }

          if (this.selectedGrupoId !== null) {
            const cached = this.ejerciciosPorGrupoCache.get(this.selectedGrupoId);
            if (cached && cached.length > 0) {
              this.selectedEjercicios = this.ejercicioMetaStorageService.enrichEjercicios(
                cached,
                this.selectedGrupoId,
              );
              this.hasLoadedGrupoDetalle = true;
              this.isLoadingGrupoDetalle = false;
            } else {
              this.loadSelectedGrupoDetalle();
            }
          } else {
            this.selectedEjercicios = [];
          }
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.clearEjercicioActionFlags();
          this.loadingError = true;
          if (this.gruposMusculares.length === 0) {
            this.setStatus('Error al cargar los grupos musculares. Intenta de nuevo.', 'error');
          }
          console.error('Error al cargar grupos:', err);
          this.cdr.detectChanges();
        },
      });
  }

  openCreateGrupoModal(): void {
    this.grupoFeedbackMessage = '';
    this.isEditingGrupoModal = false;
    this.editingGrupoNombre = '';
    this.editingGrupoId = null;
    this.isGrupoModalOpen = true;
  }

  openEditGrupoModal(grupo: CatalogoGrupoMuscularResumen): void {
    this.grupoFeedbackMessage = '';
    this.isEditingGrupoModal = true;
    this.editingGrupoNombre = grupo.nombre;
    this.editingGrupoId = grupo.id;
    this.selectedGrupoId = grupo.id;
    this.isGrupoModalOpen = true;
  }

  closeGrupoModal(): void {
    this.isGrupoModalOpen = false;
    this.isEditingGrupoModal = false;
    this.editingGrupoNombre = '';
    this.editingGrupoId = null;
  }

  onSaveGrupoModal(nombre: string): void {
    if (this.isEditingGrupoModal) {
      this.updateGrupoMuscular(nombre);
    } else {
      this.createGrupoMuscular(nombre);
    }
  }

  openCreateEjercicioModal(): void {
    if (this.gruposMusculares.length === 0) {
      this.setStatus('Crea un grupo muscular primero', 'error');
      return;
    }
    this.ejercicioFeedbackMessage = '';
    this.isEditingEjercicioModal = false;
    this.editingEjercicioNombre = '';
    this.editingEjercicioId = null;
    this.isEjercicioModalOpen = true;
  }

  openEditEjercicioModal(ejercicio: CatalogoEjercicio): void {
    this.ejercicioFeedbackMessage = '';
    this.isEditingEjercicioModal = true;
    this.editingEjercicioNombre = ejercicio.nombre;
    this.editingEjercicioId = ejercicio.id;
    const enriched = this.ejercicioMetaStorageService.enrichEjercicio(ejercicio, this.selectedGrupoId ?? undefined);
    this.editingEjercicioData = {
      id: enriched.id,
      nombre: enriched.nombre,
      grupoMuscularId: enriched.grupoMuscularId ?? this.selectedGrupoId ?? undefined,
      imagenUrl: enriched.imagenUrl,
      descripcion: enriched.descripcion,
      equipamiento: enriched.equipamiento,
      tecnica: enriched.tecnica,
    };
    this.isEjercicioModalOpen = true;
  }

  closeEjercicioModal(): void {
    const shouldReopenDetalle = this.wasEditingFromDetalle && !!this.selectedEjercicioDetalle;
    this.isEjercicioModalOpen = false;
    this.isEditingEjercicioModal = false;
    this.editingEjercicioNombre = '';
    this.editingEjercicioId = null;
    this.editingEjercicioData = null;
    this.wasEditingFromDetalle = false;

    if (shouldReopenDetalle) {
      this.isDetalleModalOpen = true;
    }
  }

  openDetalleModal(ejercicio: CatalogoEjercicio): void {
    const enriched = this.ejercicioMetaStorageService.enrichEjercicio(ejercicio, this.selectedGrupoId ?? undefined);
    this.selectedEjercicioDetalle = enriched;
    this.isDetalleModalOpen = true;
  }

  closeDetalleModal(): void {
    this.isDetalleModalOpen = false;
    this.selectedEjercicioDetalle = null;
    this.wasEditingFromDetalle = false;
  }

  onEditFromDetalle(ejercicio: CatalogoEjercicio): void {
    this.wasEditingFromDetalle = true;
    this.isDetalleModalOpen = false;
    this.openEditEjercicioModal(ejercicio);
  }

  onSaveEjercicioModal(event: SaveEjercicioEvent | string): void {
    if (typeof event === 'string') {
      if (this.isEditingEjercicioModal && this.editingEjercicioId) {
        this.saveEditEjercicio({ id: this.editingEjercicioId, nombre: event });
      } else {
        this.createEjercicio(event);
      }
      return;
    }

    if (this.isEditingEjercicioModal && this.editingEjercicioId) {
      this.saveEditEjercicioComplete(event);
    } else {
      this.createEjercicioComplete(event);
    }
  }

  onGrupoChange(grupoId: number | null): void {
    this.selectedGrupoId = grupoId;
    this.catalogoBusquedaResultados = null;
    if (grupoId === null) {
      this.loadCatalogoCompleto();
    } else {
      this.loadSelectedGrupoDetalle();
    }
    this.cdr.detectChanges();
  }

  onCatalogoSearchChange(termino: string): void {
    this.terminoBusquedaActual = termino;
    if (!termino.trim()) {
      this.catalogoBusquedaResultados = null;
      this.cdr.detectChanges();
    }
    this.catalogoSearch$.next(termino);
  }

  private eliminarDeCatalogos(ejercicioId: number): void {
    this.catalogoCompletoEjercicios = this.catalogoCompletoEjercicios.filter(
      (item) => item.id !== ejercicioId,
    );
    if (this.catalogoBusquedaResultados !== null) {
      this.catalogoBusquedaResultados = this.catalogoBusquedaResultados.filter(
        (item) => item.id !== ejercicioId,
      );
    }
  }

  private actualizarEnCatalogos(
    ejercicioId: number,
    actualizador: (ej: CatalogoEjercicio) => CatalogoEjercicio,
  ): void {
    this.catalogoCompletoEjercicios = this.catalogoCompletoEjercicios
      .map((ej) => (ej.id === ejercicioId ? actualizador(ej) : ej))
      .sort((a, b) => a.nombre.localeCompare(b.nombre));
    if (this.catalogoBusquedaResultados !== null) {
      this.catalogoBusquedaResultados = this.catalogoBusquedaResultados
        .map((ej) => (ej.id === ejercicioId ? actualizador(ej) : ej))
        .sort((a, b) => a.nombre.localeCompare(b.nombre));
    }
  }

  private refrescarVistaActiva(): void {
    if (this.terminoBusquedaActual.trim()) {
      this.catalogoSearch$.next(this.terminoBusquedaActual);
    } else if (this.selectedGrupoId === null) {
      this.loadCatalogoCompleto();
    }
  }

  private loadSelectedGrupoDetalle(options?: { silent?: boolean }): void {
    if (!this.selectedGrupoId) {
      this.selectedEjercicios = [];
      this.hasLoadedGrupoDetalle = false;
      this.cdr.detectChanges();
      return;
    }

    const requestedGroupId = this.selectedGrupoId;
    const cached = this.ejerciciosPorGrupoCache.get(requestedGroupId);
    const hasCachedData = Array.isArray(cached) && cached.length > 0;

    if (hasCachedData) {
      this.selectedEjercicios = cached;
      this.hasLoadedGrupoDetalle = true;
    } else {
      this.selectedEjercicios = [];
      this.hasLoadedGrupoDetalle = false;
    }

    this.isLoadingGrupoDetalle = options?.silent ? false : !hasCachedData;
    this.cdr.detectChanges();

    this.planEntrenamientoApiService
      .getEjerciciosByGrupoMuscularId(requestedGroupId)
      .pipe(
        timeout(this.requestTimeoutMs),
        catchError((errorEjercicios) => {
          console.warn(
            'Fallo o timeout en ejercicios por grupo. Se usa fallback:',
            errorEjercicios,
          );
          return this.planEntrenamientoApiService.getGrupoMuscularById(requestedGroupId).pipe(
            timeout(this.requestTimeoutMs),
            map((grupo) => grupo.ejercicios ?? []),
          );
        }),
        finalize(() => {
          if (!hasCachedData && !options?.silent) {
            this.isLoadingGrupoDetalle = false;
          }
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (ejercicios) => {
          this.ejerciciosPorGrupoCache.set(requestedGroupId, ejercicios);
          if (this.selectedGrupoId !== requestedGroupId) {
            return;
          }
          this.selectedEjercicios = ejercicios;
          this.hasLoadedGrupoDetalle = true;
          this.isLoadingGrupoDetalle = false;
          this.cdr.detectChanges();
        },
        error: (err) => {
          if (this.selectedGrupoId !== requestedGroupId) {
            return;
          }
          const cachedForGroup = this.ejerciciosPorGrupoCache.get(requestedGroupId) ?? [];
          if (cachedForGroup.length > 0) {
            this.selectedEjercicios = cachedForGroup;
            this.hasLoadedGrupoDetalle = true;
            this.cdr.detectChanges();
            return;
          }
          this.selectedEjercicios = [];
          this.hasLoadedGrupoDetalle = false;
          this.isLoadingGrupoDetalle = false;
          this.setStatus('No se pudo cargar el detalle del grupo muscular seleccionado.', 'error');
          console.error('Error al cargar detalle de grupo:', err);
          this.cdr.detectChanges();
        },
      });
  }

  createGrupoMuscular(nombreRaw: string): void {
    const nombre = nombreRaw.trim();
    this.statusMessage = '';
    this.grupoFeedbackMessage = '';

    if (!nombre) {
      this.grupoFeedbackMessage = 'El nombre del grupo muscular es obligatorio';
      this.grupoFeedbackType = 'error';
      return;
    }

    const normalizedNombre = this.normalizeName(nombre);
    const existsGroup = this.gruposMusculares.some(
      (grupo) => this.normalizeName(grupo.nombre) === normalizedNombre,
    );

    if (existsGroup) {
      this.grupoFeedbackMessage = 'El grupo muscular ya existe y no se puede volver a crear.';
      this.grupoFeedbackType = 'error';
      return;
    }

    this.isCreatingGrupo = true;
    const optimisticId = -Date.now();
    const optimisticGroup: CatalogoGrupoMuscularResumen = {
      id: optimisticId,
      nombre: normalizedNombre,
    };

    this.gruposMusculares = [...this.gruposMusculares, optimisticGroup].sort((a, b) =>
      a.nombre.localeCompare(b.nombre),
    );
    this.selectedGrupoId = optimisticId;
    this.selectedEjercicios = [];
    this.hasLoadedGrupoDetalle = true;
    this.ejerciciosPorGrupoCache.set(optimisticId, []);

    if (this.createGrupoUnlockTimeoutId) {
      clearTimeout(this.createGrupoUnlockTimeoutId);
    }

    this.createGrupoUnlockTimeoutId = setTimeout(() => {
      this.isCreatingGrupo = false;
      this.grupoFeedbackMessage = 'La solicitud esta tardando demasiado. Actualizando lista...';
      this.grupoFeedbackType = 'info';
      this.loadGruposMusculares();
    }, this.requestTimeoutMs);

    this.planEntrenamientoApiService
      .createGrupoMuscular({ nombre })
      .pipe(
        timeout(10000),
        finalize(() => {
          this.isCreatingGrupo = false;
          if (this.createGrupoUnlockTimeoutId) {
            clearTimeout(this.createGrupoUnlockTimeoutId);
            this.createGrupoUnlockTimeoutId = null;
          }
        }),
      )
      .subscribe({
        next: (response: CreateGrupoMuscularResponse) => {
          this.isCreatingGrupo = false;
          this.grupoFeedbackMessage = `Grupo muscular "${response.nombre}" creado correctamente`;
          this.grupoFeedbackType = 'success';

          const groupsWithoutOptimistic = this.gruposMusculares.filter(
            (g) => g.id !== optimisticId,
          );
          const existsRealGroup = groupsWithoutOptimistic.some((g) => g.id === response.id);

          this.gruposMusculares = existsRealGroup
            ? groupsWithoutOptimistic
            : [...groupsWithoutOptimistic, { id: response.id, nombre: response.nombre }].sort(
              (a, b) => a.nombre.localeCompare(b.nombre),
            );

          this.selectedGrupoId = response.id;
          this.selectedEjercicios = [];
          this.hasLoadedGrupoDetalle = true;
          this.ejerciciosPorGrupoCache.delete(optimisticId);
          this.ejerciciosPorGrupoCache.set(response.id, []);

          this.closeGrupoModal();
          this.loadGruposMusculares();
        },
        error: (err) => {
          this.isCreatingGrupo = false;
          this.gruposMusculares = this.gruposMusculares.filter((g) => g.id !== optimisticId);
          this.ejerciciosPorGrupoCache.delete(optimisticId);

          if (this.selectedGrupoId === optimisticId) {
            this.selectedGrupoId =
              this.gruposMusculares.length > 0 ? this.gruposMusculares[0].id : null;
            this.loadSelectedGrupoDetalle();
          }

          this.grupoFeedbackMessage = this.getErrorMessage(err, 'Error al crear el grupo muscular');
          this.grupoFeedbackType = 'error';
          console.error(err);
        },
      });
  }

  updateGrupoMuscular(nombreRaw: string): void {
    const grupoId = Number(this.selectedGrupoId);
    const nombre = nombreRaw.trim();
    this.grupoFeedbackMessage = '';

    if (!Number.isInteger(grupoId) || grupoId <= 0) {
      this.grupoFeedbackMessage = 'Debes seleccionar un grupo muscular valido';
      this.grupoFeedbackType = 'error';
      return;
    }

    if (!nombre) {
      this.grupoFeedbackMessage = 'El nombre del grupo muscular es obligatorio';
      this.grupoFeedbackType = 'error';
      return;
    }

    const normalizedNombre = this.normalizeName(nombre);
    const duplicate = this.gruposMusculares.some(
      (grupo) => grupo.id !== grupoId && this.normalizeName(grupo.nombre) === normalizedNombre,
    );

    if (duplicate) {
      this.grupoFeedbackMessage =
        'El grupo muscular ya existe y no se puede guardar con ese nombre.';
      this.grupoFeedbackType = 'error';
      return;
    }

    const originalGroups = [...this.gruposMusculares];
    this.isUpdatingGrupo = true;

    if (this.updateGrupoUnlockTimeoutId) {
      clearTimeout(this.updateGrupoUnlockTimeoutId);
    }

    this.updateGrupoUnlockTimeoutId = setTimeout(() => {
      this.isUpdatingGrupo = false;
      this.grupoFeedbackMessage = 'La actualizacion esta tardando demasiado. Refrescando datos...';
      this.grupoFeedbackType = 'info';
      this.loadGruposMusculares();
    }, this.requestTimeoutMs);

    this.gruposMusculares = this.gruposMusculares
      .map((g) => (g.id === grupoId ? { ...g, nombre: normalizedNombre } : g))
      .sort((a, b) => a.nombre.localeCompare(b.nombre));

    this.planEntrenamientoApiService
      .updateGrupoMuscular(grupoId, { nombre: normalizedNombre })
      .pipe(
        finalize(() => {
          this.isUpdatingGrupo = false;
          if (this.updateGrupoUnlockTimeoutId) {
            clearTimeout(this.updateGrupoUnlockTimeoutId);
            this.updateGrupoUnlockTimeoutId = null;
          }
        }),
      )
      .subscribe({
        next: (response: UpdateGrupoMuscularResponse) => {
          this.isUpdatingGrupo = false;
          this.gruposMusculares = this.gruposMusculares
            .map((g) => (g.id === response.id ? { ...g, nombre: response.nombre } : g))
            .sort((a, b) => a.nombre.localeCompare(b.nombre));
          this.grupoFeedbackMessage = `Grupo muscular "${response.nombre}" actualizado correctamente`;
          this.grupoFeedbackType = 'success';
          this.closeGrupoModal();
          this.loadGruposMusculares();
        },
        error: (err) => {
          this.isUpdatingGrupo = false;
          this.gruposMusculares = originalGroups;
          this.grupoFeedbackMessage = this.getErrorMessage(
            err,
            'Error al actualizar el grupo muscular',
          );
          this.grupoFeedbackType = 'error';
        },
      });
  }

  createEjercicio(nombreRaw: string): void {
    const nombre = nombreRaw.trim();
    this.statusMessage = '';
    this.ejercicioFeedbackMessage = '';

    if (!nombre) {
      this.ejercicioFeedbackMessage = 'El nombre del ejercicio es obligatorio';
      this.ejercicioFeedbackType = 'error';
      return;
    }

    if (!this.selectedGrupoId) {
      this.ejercicioFeedbackMessage = 'Debes seleccionar un grupo muscular';
      this.ejercicioFeedbackType = 'error';
      return;
    }

    const grupoMuscularId = Number(this.selectedGrupoId);
    if (!Number.isInteger(grupoMuscularId) || grupoMuscularId <= 0) {
      this.ejercicioFeedbackMessage = 'Debes seleccionar un grupo muscular valido';
      this.ejercicioFeedbackType = 'error';
      return;
    }

    const normalizedNombre = this.normalizeName(nombre);
    const existsInSelectedGroup = this.selectedEjercicios.some(
      (ejercicio) => this.normalizeName(ejercicio.nombre) === normalizedNombre,
    );

    if (existsInSelectedGroup) {
      this.ejercicioFeedbackMessage = 'El ejercicio ya existe y no se puede volver a crear.';
      this.ejercicioFeedbackType = 'error';
      return;
    }

    const tempId = -Date.now() - Math.random();
    const newEjercicio = { id: tempId, nombre: normalizedNombre };
    const currentGroupId = this.selectedGrupoId;
    const currentList = this.ejerciciosPorGrupoCache.get(currentGroupId) ?? this.selectedEjercicios;
    const updatedList = [...currentList, newEjercicio].sort((a, b) =>
      a.nombre.localeCompare(b.nombre),
    );

    this.ejerciciosPorGrupoCache.set(grupoMuscularId, updatedList);
    this.selectedEjercicios = updatedList;
    this.hasLoadedGrupoDetalle = true;
    this.ejercicioFeedbackMessage = '';

    if (this.createEjercicioUnlockTimeoutId) {
      clearTimeout(this.createEjercicioUnlockTimeoutId);
    }

    this.createEjercicioUnlockTimeoutId = setTimeout(() => {
      this.isCreatingEjercicio = false;
      this.ejercicioFeedbackMessage = 'La solicitud esta tardando demasiado. Actualizando lista...';
      this.ejercicioFeedbackType = 'info';
      this.loadGruposMusculares();
    }, this.requestTimeoutMs);

    this.planEntrenamientoApiService
      .createEjercicio({ nombre: normalizedNombre, grupoMuscularId })
      .pipe(
        timeout(10000),
        finalize(() => {
          this.isCreatingEjercicio = false;
          if (this.createEjercicioUnlockTimeoutId) {
            clearTimeout(this.createEjercicioUnlockTimeoutId);
            this.createEjercicioUnlockTimeoutId = null;
          }
        }),
      )
      .subscribe({
        next: (response: CreateEjercicioResponse) => {
          this.ejercicioFeedbackMessage = `✓ "${response.nombre}" creado correctamente`;
          this.ejercicioFeedbackType = 'success';

          if (currentGroupId) {
            const list =
              this.ejerciciosPorGrupoCache.get(currentGroupId) ?? this.selectedEjercicios;
            const synced = list
              .map((ej) => (ej.id === tempId ? { id: response.id, nombre: response.nombre } : ej))
              .sort((a, b) => a.nombre.localeCompare(b.nombre));

            this.ejerciciosPorGrupoCache.set(currentGroupId, synced);
            this.selectedEjercicios = synced;
          }

          this.closeEjercicioModal();
          this.loadGruposMusculares();
          this.refrescarVistaActiva();
        },
        error: (err) => {
          if (currentGroupId) {
            const list =
              this.ejerciciosPorGrupoCache.get(currentGroupId) ?? this.selectedEjercicios;
            const filtered = list.filter((ej) => ej.id !== tempId);
            this.ejerciciosPorGrupoCache.set(currentGroupId, filtered);
            this.selectedEjercicios = filtered;
          }

          this.ejercicioFeedbackMessage = this.getErrorMessage(err, 'Error al crear el ejercicio');
          this.ejercicioFeedbackType = 'error';
          console.error(err);
        },
      });
  }

  createEjercicioComplete(event: SaveEjercicioEvent): void {
    const nombre = event.nombre.trim();
    const targetGrupoId = Number(event.grupoMuscularId || this.selectedGrupoId);
    this.statusMessage = '';
    this.ejercicioFeedbackMessage = '';

    if (!nombre) {
      this.ejercicioFeedbackMessage = 'El nombre del ejercicio es obligatorio';
      this.ejercicioFeedbackType = 'error';
      return;
    }

    if (!Number.isInteger(targetGrupoId) || targetGrupoId <= 0) {
      this.ejercicioFeedbackMessage = 'Debes seleccionar un grupo muscular valido';
      this.ejercicioFeedbackType = 'error';
      return;
    }

    const normalizedNombre = this.normalizeName(nombre);
    const targetList = this.ejerciciosPorGrupoCache.get(targetGrupoId) ?? (targetGrupoId === this.selectedGrupoId ? this.selectedEjercicios : []);
    const exists = targetList.some(
      (ej) => this.normalizeName(ej.nombre) === normalizedNombre,
    );

    if (exists) {
      this.ejercicioFeedbackMessage = 'El ejercicio ya existe y no se puede volver a crear.';
      this.ejercicioFeedbackType = 'error';
      return;
    }

    if (!event.imagenFile) {
      this.ejercicioFeedbackMessage = 'El ejercicio necesita una imagen';
      this.ejercicioFeedbackType = 'error';
      return;
    }

    this.isCreatingEjercicio = true;
    this.planEntrenamientoApiService
      .registrarEjercicio({
        nombre: normalizedNombre,
        descripcion: event.descripcion,
        grupoMuscularId: targetGrupoId,
        imagen: event.imagenFile,
      })
      .pipe(
        finalize(() => {
          this.isCreatingEjercicio = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (response: RegistrarEjercicioResponse) => {
          const newId = response.id;
          this.ejercicioMetaStorageService.saveMeta(newId, {
            descripcion: response.descripcion ?? event.descripcion,
            equipamiento: event.equipamiento,
            tecnica: event.tecnica,
          });

          const newEj: CatalogoEjercicio = this.ejercicioMetaStorageService.enrichEjercicio(
            {
              id: newId,
              nombre: response.nombre,
              grupoMuscularId: response.grupo_muscular_id,
              imagenUrl: response.imagen,
              descripcion: response.descripcion ?? event.descripcion,
              equipamiento: event.equipamiento,
              tecnica: event.tecnica,
            },
            targetGrupoId,
          );

          if (targetGrupoId === this.selectedGrupoId) {
            const updated = [...this.selectedEjercicios, newEj].sort((a, b) =>
              a.nombre.localeCompare(b.nombre),
            );
            this.selectedEjercicios = updated;
            this.ejerciciosPorGrupoCache.set(targetGrupoId, updated);
            this.hasLoadedGrupoDetalle = true;
          } else {
            this.ejerciciosPorGrupoCache.delete(targetGrupoId);
          }

          this.setStatus(`"${response.nombre}" registrado correctamente.`, 'success');
          this.closeEjercicioModal();
          this.loadGruposMusculares();
          this.refrescarVistaActiva();
        },
        error: (err) => {
          this.ejercicioFeedbackMessage = this.getErrorMessage(err, 'Error al crear el ejercicio');
          this.ejercicioFeedbackType = 'error';
          this.cdr.detectChanges();
        },
      });
  }

  saveEditEjercicioComplete(event: SaveEjercicioEvent): void {
    const ejercicioId = event.id || this.editingEjercicioId;
    const currentGrupoId = Number(this.selectedGrupoId);
    const targetGrupoId = Number(event.grupoMuscularId);
    const nombre = event.nombre.trim();

    if (!ejercicioId || ejercicioId <= 0) {
      this.ejercicioFeedbackMessage = 'Debes seleccionar un ejercicio valido para editar';
      this.ejercicioFeedbackType = 'error';
      return;
    }

    if (!Number.isInteger(targetGrupoId) || targetGrupoId <= 0) {
      this.ejercicioFeedbackMessage = 'Debes seleccionar un grupo muscular valido';
      this.ejercicioFeedbackType = 'error';
      return;
    }

    const normalizedNombre = this.normalizeName(nombre);
    const targetList = this.ejerciciosPorGrupoCache.get(targetGrupoId) ?? (targetGrupoId === currentGrupoId ? this.selectedEjercicios : []);
    const duplicate = targetList.some(
      (ej) => ej.id !== ejercicioId && this.normalizeName(ej.nombre) === normalizedNombre,
    );

    if (duplicate) {
      this.ejercicioFeedbackMessage =
        'El ejercicio ya existe y no se puede guardar con ese nombre.';
      this.ejercicioFeedbackType = 'error';
      return;
    }

    this.ejercicioMetaStorageService.saveMeta(ejercicioId, {
      descripcion: event.descripcion,
      equipamiento: event.equipamiento,
      tecnica: event.tecnica,
    });

    const previousList = [...this.selectedEjercicios];
    this.isUpdatingEjercicio = true;
    this.pendingEditEjercicioId = ejercicioId;

    if (this.updateEjercicioUnlockTimeoutId) {
      clearTimeout(this.updateEjercicioUnlockTimeoutId);
    }

    this.updateEjercicioUnlockTimeoutId = setTimeout(() => {
      this.clearEjercicioActionFlags();
      this.ejercicioFeedbackMessage =
        'La actualizacion esta tardando demasiado. Refrescando ejercicios...';
      this.ejercicioFeedbackType = 'info';
      this.loadGruposMusculares();
    }, this.requestTimeoutMs);

    this.planEntrenamientoApiService
      .updateEjercicio(ejercicioId, { nombre: normalizedNombre, grupoMuscularId: targetGrupoId })
      .pipe(
        finalize(() => {
          this.isUpdatingEjercicio = false;
          if (this.updateEjercicioUnlockTimeoutId) {
            clearTimeout(this.updateEjercicioUnlockTimeoutId);
            this.updateEjercicioUnlockTimeoutId = null;
          }
        }),
      )
      .subscribe({
        next: (response: UpdateEjercicioResponse) => {
          this.clearEjercicioActionFlags();

          if (event.imagenFile) {
            this.planEntrenamientoApiService
              .uploadEjercicioImagen(ejercicioId, event.imagenFile)
              .subscribe({
                next: (imgRes) => {
                  this.applyEjercicioImagenUrl(ejercicioId, imgRes.imagenUrl);
                },
                error: (err) => console.error('Error al subir imagen tras edicion:', err),
              });
          }

          if (targetGrupoId !== currentGrupoId) {
            if (currentGrupoId > 0) {
              const updatedCurrentList = this.selectedEjercicios.filter((ej) => ej.id !== ejercicioId);
              this.selectedEjercicios = updatedCurrentList;
              this.ejerciciosPorGrupoCache.set(currentGrupoId, updatedCurrentList);
            }

            const targetCache = this.ejerciciosPorGrupoCache.get(targetGrupoId);
            if (targetCache) {
              const movedEj: CatalogoEjercicio = this.ejercicioMetaStorageService.enrichEjercicio({
                id: response.id,
                nombre: response.nombre,
                grupoMuscularId: targetGrupoId,
                imagenUrl: this.editingEjercicioData?.imagenUrl,
                descripcion: event.descripcion,
                equipamiento: event.equipamiento,
                tecnica: event.tecnica,
              }, targetGrupoId);
              this.ejerciciosPorGrupoCache.set(targetGrupoId, [...targetCache, movedEj].sort((a, b) => a.nombre.localeCompare(b.nombre)));
            }
          } else {
            const updatedList = this.selectedEjercicios
              .map((ej) => {
                if (ej.id === response.id) {
                  return this.ejercicioMetaStorageService.enrichEjercicio({
                    ...ej,
                    nombre: response.nombre,
                    grupoMuscularId: targetGrupoId,
                    descripcion: event.descripcion,
                    equipamiento: event.equipamiento,
                    tecnica: event.tecnica,
                  }, currentGrupoId);
                }
                return ej;
              })
              .sort((a, b) => a.nombre.localeCompare(b.nombre));

            this.selectedEjercicios = updatedList;
            this.ejerciciosPorGrupoCache.set(currentGrupoId, updatedList);
          }

          if (this.selectedEjercicioDetalle?.id === ejercicioId) {
            this.selectedEjercicioDetalle = this.ejercicioMetaStorageService.enrichEjercicio({
              ...this.selectedEjercicioDetalle,
              nombre: response.nombre,
              grupoMuscularId: targetGrupoId,
              descripcion: event.descripcion,
              equipamiento: event.equipamiento,
              tecnica: event.tecnica,
            }, targetGrupoId);
          }

          this.actualizarEnCatalogos(response.id, (ej) =>
            this.ejercicioMetaStorageService.enrichEjercicio(
              {
                ...ej,
                nombre: response.nombre,
                grupoMuscularId: targetGrupoId,
                descripcion: event.descripcion,
                equipamiento: event.equipamiento,
                tecnica: event.tecnica,
              },
              targetGrupoId,
            ),
          );

          this.ejercicioFeedbackMessage = `Ejercicio "${response.nombre}" actualizado correctamente`;
          this.ejercicioFeedbackType = 'success';
          this.closeEjercicioModal();
          this.loadGruposMusculares();
          this.refrescarVistaActiva();
        },
        error: (err) => {
          this.clearEjercicioActionFlags();
          this.selectedEjercicios = previousList;
          this.ejerciciosPorGrupoCache.set(currentGrupoId, previousList);
          this.ejercicioFeedbackMessage = this.getErrorMessage(
            err,
            'Error al actualizar el ejercicio',
          );
          this.ejercicioFeedbackType = 'error';
        },
      });
  }

  saveEditEjercicio(event: { id: number; nombre: string }): void {
    const ejercicioId = event.id;
    const grupoId = Number(this.selectedGrupoId);
    const nombre = event.nombre.trim();

    if (!Number.isInteger(ejercicioId) || ejercicioId <= 0) {
      this.ejercicioFeedbackMessage = 'Debes seleccionar un ejercicio valido para editar';
      this.ejercicioFeedbackType = 'error';
      return;
    }

    if (!Number.isInteger(grupoId) || grupoId <= 0) {
      this.ejercicioFeedbackMessage = 'Debes seleccionar un grupo muscular valido';
      this.ejercicioFeedbackType = 'error';
      return;
    }

    const normalizedNombre = this.normalizeName(nombre);
    const duplicate = this.selectedEjercicios.some(
      (ej) => ej.id !== ejercicioId && this.normalizeName(ej.nombre) === normalizedNombre,
    );

    if (duplicate) {
      this.ejercicioFeedbackMessage =
        'El ejercicio ya existe y no se puede guardar con ese nombre.';
      this.ejercicioFeedbackType = 'error';
      return;
    }

    const previousList = [...this.selectedEjercicios];
    const updatedList = this.selectedEjercicios
      .map((ej) => (ej.id === ejercicioId ? { ...ej, nombre: normalizedNombre } : ej))
      .sort((a, b) => a.nombre.localeCompare(b.nombre));

    this.isUpdatingEjercicio = true;
    this.pendingEditEjercicioId = ejercicioId;

    if (this.updateEjercicioUnlockTimeoutId) {
      clearTimeout(this.updateEjercicioUnlockTimeoutId);
    }

    this.updateEjercicioUnlockTimeoutId = setTimeout(() => {
      this.clearEjercicioActionFlags();
      this.ejercicioFeedbackMessage =
        'La actualizacion esta tardando demasiado. Refrescando ejercicios...';
      this.ejercicioFeedbackType = 'info';
      this.loadGruposMusculares();
    }, this.requestTimeoutMs);

    this.selectedEjercicios = updatedList;
    this.ejerciciosPorGrupoCache.set(grupoId, updatedList);

    this.planEntrenamientoApiService
      .updateEjercicio(ejercicioId, { nombre: normalizedNombre })
      .pipe(
        finalize(() => {
          this.isUpdatingEjercicio = false;
          if (this.updateEjercicioUnlockTimeoutId) {
            clearTimeout(this.updateEjercicioUnlockTimeoutId);
            this.updateEjercicioUnlockTimeoutId = null;
          }
        }),
      )
      .subscribe({
        next: (response: UpdateEjercicioResponse) => {
          this.clearEjercicioActionFlags();
          const syncedList = this.selectedEjercicios
            .map((ej) => (ej.id === response.id ? { ...ej, nombre: response.nombre } : ej))
            .sort((a, b) => a.nombre.localeCompare(b.nombre));

          this.selectedEjercicios = syncedList;
          this.ejerciciosPorGrupoCache.set(grupoId, syncedList);
          this.actualizarEnCatalogos(response.id, (ej) => ({ ...ej, nombre: response.nombre }));
          this.ejercicioFeedbackMessage = `Ejercicio "${response.nombre}" actualizado correctamente`;
          this.ejercicioFeedbackType = 'success';
          this.closeEjercicioModal();
          this.loadGruposMusculares();
          this.refrescarVistaActiva();
        },
        error: (err) => {
          this.clearEjercicioActionFlags();
          this.selectedEjercicios = previousList;
          this.ejerciciosPorGrupoCache.set(grupoId, previousList);
          this.ejercicioFeedbackMessage = this.getErrorMessage(
            err,
            'Error al actualizar el ejercicio',
          );
          this.ejercicioFeedbackType = 'error';
        },
      });
  }

  removeEjercicio(ejercicio: CatalogoEjercicio): void {
    const grupoId = Number(ejercicio.grupoMuscularId ?? this.selectedGrupoId ?? 0);

    this.isDeletingEjercicio = true;
    this.pendingDeleteEjercicioId = ejercicio.id;

    if (this.deleteEjercicioUnlockTimeoutId) {
      clearTimeout(this.deleteEjercicioUnlockTimeoutId);
    }

    this.deleteEjercicioUnlockTimeoutId = setTimeout(() => {
      this.clearEjercicioActionFlags();
      this.ejercicioFeedbackMessage =
        'La eliminacion esta tardando demasiado. Refrescando ejercicios...';
      this.ejercicioFeedbackType = 'info';
      this.loadGruposMusculares();
    }, this.requestTimeoutMs);

    const previousList = [...this.selectedEjercicios];
    const previousCatalogo = [...this.catalogoCompletoEjercicios];
    const previousBusqueda =
      this.catalogoBusquedaResultados !== null ? [...this.catalogoBusquedaResultados] : null;
    const filteredList = previousList.filter((item) => item.id !== ejercicio.id);

    this.selectedEjercicios = filteredList;
    if (grupoId > 0 && this.selectedGrupoId === grupoId) {
      this.ejerciciosPorGrupoCache.set(grupoId, filteredList);
    }
    this.eliminarDeCatalogos(ejercicio.id);

    this.planEntrenamientoApiService
      .eliminarEjercicioCatalogo(ejercicio.id)
      .pipe(
        finalize(() => {
          this.isDeletingEjercicio = false;
          if (this.deleteEjercicioUnlockTimeoutId) {
            clearTimeout(this.deleteEjercicioUnlockTimeoutId);
            this.deleteEjercicioUnlockTimeoutId = null;
          }
        }),
      )
      .subscribe({
        next: (response: DeleteEjercicioResponse) => {
          this.clearEjercicioActionFlags();
          this.ejercicioFeedbackMessage = response.message;
          this.ejercicioFeedbackType = 'success';
          this.loadGruposMusculares();
          this.refrescarVistaActiva();
        },
        error: (err) => {
          this.clearEjercicioActionFlags();
          this.selectedEjercicios = previousList;
          this.catalogoCompletoEjercicios = previousCatalogo;
          this.catalogoBusquedaResultados = previousBusqueda;
          if (grupoId > 0 && this.selectedGrupoId === grupoId) {
            this.ejerciciosPorGrupoCache.set(grupoId, previousList);
          }
          const message = this.getErrorMessage(err, 'Error al eliminar el ejercicio');
          this.ejercicioFeedbackMessage = message;
          this.ejercicioFeedbackType = 'error';
          this.setStatus(message, 'error');
          this.cdr.detectChanges();
        },
      });
  }

  triggerImageUpload(ejercicio: CatalogoEjercicio): void {
    if (this.isUploadingImagenEjercicioId) {
      return;
    }

    if (this.recentlyUploadedTimeoutId) {
      clearTimeout(this.recentlyUploadedTimeoutId);
      this.recentlyUploadedTimeoutId = null;
    }
    this.recentlyUploadedImagenEjercicioId = null;

    this.imagenUploadTargetEjercicioId = ejercicio.id;
    this.imagenFileInputRef.nativeElement.value = '';
    this.imagenFileInputRef.nativeElement.click();
  }

  onImagenFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    const ejercicioId = this.imagenUploadTargetEjercicioId;
    this.imagenUploadTargetEjercicioId = null;

    if (!file || !ejercicioId) {
      return;
    }

    if (!file.type.startsWith('image/')) {
      this.ejercicioFeedbackMessage = 'El archivo seleccionado debe ser una imagen.';
      this.ejercicioFeedbackType = 'error';
      return;
    }

    if (file.size > MAX_IMAGEN_SIZE_BYTES) {
      this.ejercicioFeedbackMessage = 'La imagen no puede superar los 5 MB.';
      this.ejercicioFeedbackType = 'error';
      return;
    }

    this.isUploadingImagenEjercicioId = ejercicioId;
    this.ejercicioFeedbackMessage = '';

    this.planEntrenamientoApiService
      .uploadEjercicioImagen(ejercicioId, file)
      .pipe(
        timeout(20000),
        finalize(() => {
          this.isUploadingImagenEjercicioId = null;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (response: UploadEjercicioImagenResponse) => {
          this.applyEjercicioImagenUrl(ejercicioId, response.imagenUrl);
          this.ejercicioFeedbackMessage = 'Imagen actualizada correctamente.';
          this.ejercicioFeedbackType = 'success';

          if (this.recentlyUploadedTimeoutId) {
            clearTimeout(this.recentlyUploadedTimeoutId);
          }

          this.recentlyUploadedImagenEjercicioId = ejercicioId;
          this.recentlyUploadedTimeoutId = setTimeout(() => {
            this.recentlyUploadedImagenEjercicioId = null;
            this.recentlyUploadedTimeoutId = null;
            this.cdr.detectChanges();
          }, 2200);
        },
        error: (err) => {
          this.ejercicioFeedbackMessage = this.getErrorMessage(
            err,
            'Error al subir la imagen del ejercicio',
          );
          this.ejercicioFeedbackType = 'error';
          console.error(err);
        },
      });
  }

  private applyEjercicioImagenUrl(ejercicioId: number, imagenUrl: string): void {
    this.selectedEjercicios = this.selectedEjercicios.map((ej) =>
      ej.id === ejercicioId ? { ...ej, imagenUrl } : ej,
    );
    this.actualizarEnCatalogos(ejercicioId, (ej) => ({ ...ej, imagenUrl }));

    if (this.selectedGrupoId) {
      const currentList = this.ejerciciosPorGrupoCache.get(this.selectedGrupoId);
      if (currentList) {
        const updatedList = currentList.map((ej) =>
          ej.id === ejercicioId ? { ...ej, imagenUrl } : ej,
        );
        this.ejerciciosPorGrupoCache.set(this.selectedGrupoId, updatedList);
      }
    }
  }

  private normalizeName(value: string): string {
    return value.trim().replace(/\s+/g, ' ').toUpperCase();
  }

  private getErrorMessage(error: unknown, fallback: string): string {
    const err = error as {
      status?: number;
      name?: string;
      message?: string;
      error?: {
        message?: string | string[];
      };
    };

    if (err?.name === 'TimeoutError' || err?.status === 0) {
      return 'La solicitud tardó demasiado. El servidor podría estar lento. Intenta nuevamente.';
    }

    if (err?.status === 409) {
      return 'Ya existe un registro con ese nombre.';
    }

    const message = err?.error?.message;
    if (Array.isArray(message)) {
      return message.join(' | ');
    }

    if (typeof message === 'string' && message.trim().length > 0) {
      return message;
    }

    if (typeof err?.message === 'string' && err.message.length > 0) {
      return err.message;
    }

    return fallback;
  }

  private setStatus(message: string, type: 'success' | 'error' | 'info'): void {
    if (this.statusTimeoutId) {
      clearTimeout(this.statusTimeoutId);
      this.statusTimeoutId = null;
    }

    this.statusMessage = message;
    this.statusType = type;

    if (type === 'success') {
      this.statusTimeoutId = setTimeout(() => {
        this.statusMessage = '';
        this.statusTimeoutId = null;
      }, 3000);
    }
  }
}
