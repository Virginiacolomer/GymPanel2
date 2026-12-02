import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CatalogoEjercicio } from '../../../../core/services/plan-entrenamiento-api.service';
import { getGrupoMuscularMeta, GrupoMuscularMeta } from '../../models/grupo-muscular-meta';

export type EjercicioCategoria = 'TODOS' | 'CON_PESO' | 'SIN_PESO' | 'EN_MAQUINA';
export type ViewMode = 'grid' | 'list';
export type SortOrder = 'asc' | 'desc';

const ACENTOS_MAP: Record<string, string> = {
  á: 'a',
  é: 'e',
  í: 'i',
  ó: 'o',
  ú: 'u',
  ü: 'u',
  à: 'a',
  è: 'e',
  ì: 'i',
  ò: 'o',
  ù: 'u',
  â: 'a',
  ê: 'e',
  î: 'i',
  ô: 'o',
  û: 'u',
};

function normalizarTexto(texto: string): string {
  return texto
    .trim()
    .toLowerCase()
    .replace(/[áéíóúüàèìòùâêîôû]/g, (c) => ACENTOS_MAP[c] ?? c);
}

@Component({
  selector: 'app-ejercicios-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './ejercicios-list.html',
  styleUrl: './ejercicios-list.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EjerciciosListComponent {
  // Inputs
  readonly ejercicios = input<CatalogoEjercicio[]>([]);
  readonly selectedGrupoId = input<number | null>(null);
  readonly selectedGrupoNombre = input<string>('');
  readonly isLoadingGrupoDetalle = input<boolean>(false);
  readonly hasLoadedGrupoDetalle = input<boolean>(false);
  readonly isUpdatingEjercicio = input<boolean>(false);
  readonly isDeletingEjercicio = input<boolean>(false);
  readonly pendingEditEjercicioId = input<number | null>(null);
  readonly pendingDeleteEjercicioId = input<number | null>(null);
  readonly isUploadingImagenEjercicioId = input<number | null>(null);
  readonly recentlyUploadedImagenEjercicioId = input<number | null>(null);
  readonly gruposNombres = input<Record<number, string>>({});

  // Outputs
  readonly openDetalle = output<CatalogoEjercicio>();
  readonly openCreateEjercicio = output<void>();
  readonly openEditEjercicio = output<CatalogoEjercicio>();
  readonly uploadImage = output<CatalogoEjercicio>();
  readonly deleteEjercicio = output<CatalogoEjercicio>();
  readonly saveEdit = output<{ id: number; nombre: string }>();
  readonly searchChange = output<string>();

  // Filter & Search & View State
  readonly searchQuery = signal<string>('');
  readonly selectedCategory = signal<EjercicioCategoria>('TODOS');
  readonly sortOrder = signal<SortOrder>('asc');
  readonly viewMode = signal<ViewMode>('grid');
  readonly openMenuEjercicioId = signal<number | null>(null);
  readonly favoriteIds = signal<Set<number>>(this.loadFavoritesFromStorage());

  // Modal de preview imagen
  readonly previewImageSrc = signal<string | null>(null);
  readonly previewImageAlt = signal<string>('');

  readonly categories: { id: EjercicioCategoria; label: string }[] = [
    { id: 'TODOS', label: 'Todos' },
    { id: 'CON_PESO', label: 'Con peso' },
    { id: 'SIN_PESO', label: 'Sin peso' },
    { id: 'EN_MAQUINA', label: 'En máquina' },
  ];

  // Metadatos anatómicos del grupo actual
  readonly currentGrupoMeta = computed<GrupoMuscularMeta>(() => {
    return getGrupoMuscularMeta(this.selectedGrupoNombre());
  });
  readonly isSearchActive = computed(() => this.searchQuery().trim().length > 0);
  readonly isCatalogoCompleto = computed(() => this.selectedGrupoId() === null);

  readonly headerTitle = computed(() => {
    if (this.isSearchActive()) {
      return 'Resultados de búsqueda';
    }
    if (this.isCatalogoCompleto()) {
      return 'Catálogo completo';
    }
    return this.formatNombre(this.selectedGrupoNombre());
  });

  readonly headerDescription = computed(() => {
    if (this.isSearchActive()) {
      return `Mostrando coincidencias en todo el catálogo para "${this.searchQuery().trim()}"`;
    }
    if (this.isCatalogoCompleto()) {
      return 'Explorá todos los ejercicios disponibles en el catálogo';
    }
    return `Trabajá tu ${this.currentGrupoMeta().descripcion.toLowerCase()} con los mejores ejercicios`;
  });

  readonly headerCount = computed(() =>
    this.isSearchActive() ? this.displayedEjercicios().length : this.ejercicios().length,
  );

  // Lista filtrada y ordenada
  readonly displayedEjercicios = computed(() => {
    let list = [...this.ejercicios()];
    const query = normalizarTexto(this.searchQuery());
    const cat = this.selectedCategory();
    const sort = this.sortOrder();

    // 1. Filtro de búsqueda (sin distinguir mayúsculas ni tildes)
    if (query) {
      list = list.filter((ej) => normalizarTexto(ej.nombre).includes(query));
    }

    // 2. Filtro de categoría
    if (cat === 'CON_PESO') {
      list = list.filter((ej) => this.isConPeso(ej.nombre));
    } else if (cat === 'SIN_PESO') {
      list = list.filter((ej) => this.isSinPeso(ej.nombre));
    } else if (cat === 'EN_MAQUINA') {
      list = list.filter((ej) => this.isEnMaquina(ej.nombre));
    }

    // 3. Orden
    list.sort((a, b) => {
      const cmp = a.nombre.localeCompare(b.nombre);
      return sort === 'asc' ? cmp : -cmp;
    });

    return list;
  });

  private isConPeso(nombre: string): boolean {
    const n = nombre.toLowerCase();
    return (
      n.includes('pesa') ||
      n.includes('mancuerna') ||
      n.includes('barra') ||
      n.includes('disco') ||
      n.includes('kettlebell') ||
      n.includes('peso') ||
      n.includes('lastre')
    );
  }

  private isEnMaquina(nombre: string): boolean {
    const n = nombre.toLowerCase();
    return (
      n.includes('polea') ||
      n.includes('maquina') ||
      n.includes('máquina') ||
      n.includes('prensa') ||
      n.includes('smith') ||
      n.includes('banco') ||
      n.includes('cable') ||
      n.includes('dorsalera') ||
      n.includes('camilla')
    );
  }

  private isSinPeso(nombre: string): boolean {
    return !this.isConPeso(nombre) && !this.isEnMaquina(nombre);
  }

  formatNombre(nombre: string): string {
    if (!nombre) return '';
    const lower = nombre.toLowerCase();
    return lower.charAt(0).toUpperCase() + lower.slice(1);
  }
  getGrupoNombre(ejercicio: CatalogoEjercicio): string {
    const mapa = this.gruposNombres();
    if (ejercicio.grupoMuscularId && mapa[ejercicio.grupoMuscularId]) {
      return this.formatNombre(mapa[ejercicio.grupoMuscularId]);
    }
    return this.selectedGrupoNombre() ? this.formatNombre(this.selectedGrupoNombre()) : 'Catálogo';
  }

  setCategory(cat: EjercicioCategoria): void {
    this.selectedCategory.set(cat);
  }

  toggleSort(): void {
    this.sortOrder.update((curr) => (curr === 'asc' ? 'desc' : 'asc'));
  }

  setViewMode(mode: ViewMode): void {
    this.viewMode.set(mode);
  }

  onSearchChange(val: string): void {
    this.searchQuery.set(val);
    this.searchChange.emit(val);
  }

  clearSearch(): void {
    this.searchQuery.set('');
    this.searchChange.emit('');
  }

  toggleMenu(ejercicioId: number, event: MouseEvent): void {
    event.stopPropagation();
    this.openMenuEjercicioId.update((curr) => (curr === ejercicioId ? null : ejercicioId));
  }

  closeMenu(): void {
    this.openMenuEjercicioId.set(null);
  }

  toggleFavorite(ejercicioId: number, event: MouseEvent): void {
    event.stopPropagation();
    const updated = new Set(this.favoriteIds());
    if (updated.has(ejercicioId)) {
      updated.delete(ejercicioId);
    } else {
      updated.add(ejercicioId);
    }
    this.favoriteIds.set(updated);
    this.saveFavoritesToStorage(updated);
  }

  isFavorite(ejercicioId: number): boolean {
    return this.favoriteIds().has(ejercicioId);
  }

  onOpenDetalle(ejercicio: CatalogoEjercicio, event?: MouseEvent): void {
    if (event) {
      event.stopPropagation();
    }
    this.closeMenu();
    this.openDetalle.emit(ejercicio);
  }

  openPreview(src: string, alt: string, event?: MouseEvent): void {
    if (event) event.stopPropagation();
    this.previewImageSrc.set(src);
    this.previewImageAlt.set(alt);
  }

  closePreview(): void {
    this.previewImageSrc.set(null);
  }

  onEditAction(ejercicio: CatalogoEjercicio): void {
    this.closeMenu();
    this.openEditEjercicio.emit(ejercicio);
  }

  onUploadAction(ejercicio: CatalogoEjercicio): void {
    this.closeMenu();
    this.uploadImage.emit(ejercicio);
  }

  onDeleteAction(ejercicio: CatalogoEjercicio): void {
    this.closeMenu();
    const shouldConfirm = typeof window !== 'undefined' && typeof window.confirm === 'function';
    const confirmed = shouldConfirm
      ? window.confirm(`¿Estás seguro de que deseas eliminar el ejercicio "${ejercicio.nombre}"?`)
      : true;

    if (confirmed) {
      this.deleteEjercicio.emit(ejercicio);
    }
  }

  private loadFavoritesFromStorage(): Set<number> {
    try {
      const data = localStorage.getItem('gympanel_fav_ejercicios');
      if (data) {
        const arr = JSON.parse(data);
        if (Array.isArray(arr)) {
          return new Set<number>(arr);
        }
      }
    } catch {
      // Ignorar error de acceso a localStorage
    }
    return new Set<number>();
  }

  private saveFavoritesToStorage(favs: Set<number>): void {
    try {
      localStorage.setItem('gympanel_fav_ejercicios', JSON.stringify(Array.from(favs)));
    } catch {
      // Ignorar error de acceso a localStorage
    }
  }

  trackByEjercicioId(_index: number, ejercicio: CatalogoEjercicio): number {
    return ejercicio.id;
  }
}
