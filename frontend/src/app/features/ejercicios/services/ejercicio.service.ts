import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map, timeout } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import {
  CatalogoEjercicio,
  CatalogoGrupoMuscular,
  CatalogoGrupoMuscularResumen,
  CreateEjercicioRequest,
  CreateEjercicioResponse,
  CreateGrupoMuscularRequest,
  CreateGrupoMuscularResponse,
  DeleteEjercicioResponse,
  UpdateEjercicioRequest,
  UpdateEjercicioResponse,
  UpdateGrupoMuscularRequest,
  UpdateGrupoMuscularResponse,
  UploadEjercicioImagenResponse,
  EjercicioCatalogoApiItem,
  RegistrarEjercicioRequest,
  RegistrarEjercicioResponse,
} from '../models/ejercicio.model';

export type {
  CatalogoEjercicio,
  CatalogoGrupoMuscular,
  CatalogoGrupoMuscularResumen,
  CreateEjercicioRequest,
  CreateEjercicioResponse,
  CreateGrupoMuscularRequest,
  CreateGrupoMuscularResponse,
  DeleteEjercicioResponse,
  UpdateEjercicioRequest,
  UpdateEjercicioResponse,
  UpdateGrupoMuscularRequest,
  UpdateGrupoMuscularResponse,
  UploadEjercicioImagenResponse,
  EjercicioCatalogoApiItem,
  RegistrarEjercicioRequest,
  RegistrarEjercicioResponse,
};

@Injectable({ providedIn: 'root' })
export class EjercicioService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = environment.apiBaseUrl.replace(/\/+$/, '');

  listarCatalogo(nombre?: string): Observable<CatalogoEjercicio[]> {
    const filtro = nombre?.trim();
    const params = filtro ? new HttpParams().set('nombre', filtro) : undefined;

    return this.http
      .get<EjercicioCatalogoApiItem[]>(`${this.apiBaseUrl}/ejercicios`, { params })
      .pipe(
        timeout(10000),
        map((items) =>
          items.map((item) => ({
            id: item.id,
            nombre: item.nombre,
            descripcion: item.descripcion ?? undefined,
            imagenUrl: item.imagen,
            grupoMuscularId: item.grupo_muscular_id ?? undefined,
          })),
        ),
      );
  }
  registrarEjercicio(payload: RegistrarEjercicioRequest): Observable<RegistrarEjercicioResponse> {
    const formData = new FormData();
    formData.append('nombre', payload.nombre);
    formData.append('grupo_muscular_id', String(payload.grupoMuscularId));
    if (payload.descripcion && payload.descripcion.trim()) {
      formData.append('descripcion', payload.descripcion.trim());
    }
    formData.append('imagen', payload.imagen);

    return this.http
      .post<RegistrarEjercicioResponse>(`${this.apiBaseUrl}/ejercicios`, formData)
      .pipe(timeout(20000));
  }

  eliminarEjercicioCatalogo(ejercicioId: number): Observable<DeleteEjercicioResponse> {
    return this.http
      .delete<DeleteEjercicioResponse>(`${this.apiBaseUrl}/ejercicios/${ejercicioId}`)
      .pipe(timeout(10000));
  }
  getCatalogoGruposMusculares(): Observable<CatalogoGrupoMuscular[]> {
    return this.http.get<CatalogoGrupoMuscular[]>(
      `${this.apiBaseUrl}/plan-entrenamiento/grupos-musculares?_t=${Date.now()}`,
    );
  }

  getCatalogoGruposMuscularesResumen(): Observable<CatalogoGrupoMuscularResumen[]> {
    return this.http.get<CatalogoGrupoMuscularResumen[]>(
      `${this.apiBaseUrl}/plan-entrenamiento/grupos-musculares-resumen?_t=${Date.now()}`,
    );
  }

  getGrupoMuscularById(grupoId: number): Observable<CatalogoGrupoMuscular> {
    return this.http.get<CatalogoGrupoMuscular>(
      `${this.apiBaseUrl}/plan-entrenamiento/grupos-musculares/${grupoId}?_t=${Date.now()}`,
    );
  }

  getEjerciciosByGrupoMuscularId(grupoId: number): Observable<CatalogoEjercicio[]> {
    return this.http.get<CatalogoEjercicio[]>(
      `${this.apiBaseUrl}/plan-entrenamiento/grupos-musculares/${grupoId}/ejercicios?_t=${Date.now()}`,
    );
  }

  createEjercicio(payload: CreateEjercicioRequest): Observable<CreateEjercicioResponse> {
    return this.http
      .post<CreateEjercicioResponse>(`${this.apiBaseUrl}/plan-entrenamiento/ejercicios`, payload)
      .pipe(timeout(10000));
  }

  createGrupoMuscular(payload: CreateGrupoMuscularRequest): Observable<CreateGrupoMuscularResponse> {
    return this.http
      .post<CreateGrupoMuscularResponse>(`${this.apiBaseUrl}/plan-entrenamiento/grupos-musculares`, payload)
      .pipe(timeout(10000));
  }

  updateGrupoMuscular(
    grupoId: number,
    payload: UpdateGrupoMuscularRequest,
  ): Observable<UpdateGrupoMuscularResponse> {
    return this.http
      .patch<UpdateGrupoMuscularResponse>(`${this.apiBaseUrl}/plan-entrenamiento/grupos-musculares/${grupoId}`, payload)
      .pipe(timeout(10000));
  }

  updateEjercicio(ejercicioId: number, payload: UpdateEjercicioRequest): Observable<UpdateEjercicioResponse> {
    return this.http
      .patch<UpdateEjercicioResponse>(`${this.apiBaseUrl}/plan-entrenamiento/ejercicios/${ejercicioId}`, payload)
      .pipe(timeout(10000));
  }

  deleteEjercicio(ejercicioId: number): Observable<DeleteEjercicioResponse> {
    return this.http
      .delete<DeleteEjercicioResponse>(`${this.apiBaseUrl}/plan-entrenamiento/ejercicios/${ejercicioId}`)
      .pipe(timeout(10000));
  }

  uploadEjercicioImagen(ejercicioId: number, file: File): Observable<UploadEjercicioImagenResponse> {
    const formData = new FormData();
    formData.append('imagen', file);

    return this.http
      .post<UploadEjercicioImagenResponse>(
        `${this.apiBaseUrl}/plan-entrenamiento/ejercicios/${ejercicioId}/imagen`,
        formData,
      )
      .pipe(timeout(20000));
  }
}

