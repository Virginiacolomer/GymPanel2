import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  ActiveClientUserItem,
  ClienteItem,
  EntrenadorRegistrado,
  RegistrarEntrenadorPayload,
  UserStatus,
  UsuarioPendienteItem,
} from '../models/usuario.model';

export type {
  UserStatus,
  UsuarioPendienteItem,
  ActiveClientUserItem,
  ClienteItem,
  RegistrarEntrenadorPayload,
  EntrenadorRegistrado,
};

@Injectable({ providedIn: 'root' })
export class UsuarioService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = environment.apiBaseUrl.replace(/\/+$/, '');

  getUsuariosPendientes(): Observable<UsuarioPendienteItem[]> {
    return this.http.get<UsuarioPendienteItem[]>(`${this.apiBaseUrl}/users/pendientes`);
  }

  getClientesActivos(): Observable<ActiveClientUserItem[]> {
    return this.http.get<ActiveClientUserItem[]>(`${this.apiBaseUrl}/users/clientes-activos`);
  }

  // CU3: clientes con filtro opcional por estado.
  getClientes(estado?: UserStatus): Observable<ClienteItem[]> {
    const params = estado ? { estado } : undefined;
    return this.http.get<ClienteItem[]>(`${this.apiBaseUrl}/clientes`, { params });
  }

  // CU5 / HU-005: alta de un nuevo entrenador por otro entrenador autenticado.
  registrarEntrenador(payload: RegistrarEntrenadorPayload): Observable<EntrenadorRegistrado> {
    return this.http.post<EntrenadorRegistrado>(`${this.apiBaseUrl}/users/entrenadores`, payload);
  }

  updateEstado(userId: number, estado: UserStatus): Observable<UsuarioPendienteItem> {
    return this.http.patch<UsuarioPendienteItem>(`${this.apiBaseUrl}/users/${userId}/estado`, {
      estado,
    });
  }

  deleteUsuario(userId: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.apiBaseUrl}/users/${userId}`);
  }
}

