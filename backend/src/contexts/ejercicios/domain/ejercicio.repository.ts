import { Ejercicio } from './ejercicio';

export const EJERCICIO_REPOSITORY = Symbol('EJERCICIO_REPOSITORY');

export interface EjercicioResumenDto {
  id: number;
  nombre: string;
  descripcion: string | null;
  imagenUrl: string | null;
}

export interface EjercicioCatalogoItem {
  id: number;
  nombre: string;
  descripcion: string | null;
  imagen: string | null;
  grupoMuscularId: number | null;
}

export interface EjercicioRepository {
  guardar(ejercicio: Ejercicio): Promise<Ejercicio>;
  buscarPorId(id: number): Promise<Ejercicio | null>;
  buscarTodos(): Promise<Ejercicio[]>;
  buscarCatalogo(filtroNombre?: string): Promise<EjercicioCatalogoItem[]>;
  buscarPorGrupoMuscularId(
    grupoMuscularId: number,
  ): Promise<EjercicioResumenDto[]>;
  eliminar(id: number): Promise<void>;
}
