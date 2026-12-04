import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';
import { PageHeaderCompactComponent } from '../../shared/page-header-compact/page-header-compact';
import { PageBgComponent } from '../../shared/page-bg/page-bg';
import { DniFormatPipe } from '../../shared/pipes/dni-format.pipe';
import {
  ClienteItem,
  UserStatus,
  UsuarioService,
} from '../../features/usuarios/services/usuario.service';

type FiltroEstado = UserStatus | 'todos';

interface AccionEstado {
  etiqueta: string;
  destino: UserStatus;
  confirmar?: string;
  peligrosa: boolean;
}

// Gestion de clientes (CU3 + ciclo de estado). La pantalla solo muestra la
// accion que corresponde a cada estado; quien decide si la transicion es
// valida es el backend (dominio Usuario), y su mensaje de error se muestra tal
// cual (Paso 12).
@Component({
  standalone: true,
  imports: [PageHeaderCompactComponent, PageBgComponent, DniFormatPipe],
  templateUrl: './gestion-usuarios.html',
  styleUrl: './gestion-usuarios.css',
})
export class GestionUsuarios implements OnInit {
  private readonly usuarioService = inject(UsuarioService);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly filtrosEstado: Array<{ valor: FiltroEstado; etiqueta: string }> = [
    { valor: 'todos', etiqueta: 'Todos' },
    { valor: 'creado', etiqueta: 'Pendientes' },
    { valor: 'activo', etiqueta: 'Activos' },
    { valor: 'baja', etiqueta: 'Dados de baja' },
  ];

  readonly etiquetasEstado: Record<UserStatus, string> = {
    creado: 'Pendiente',
    activo: 'Activo',
    baja: 'Baja',
  };

  filterTerm = '';
  estadoSeleccionado: FiltroEstado = 'todos';
  isLoading = false;
  statusMessage = '';
  processingUserId: number | null = null;

  users: ClienteItem[] = [];

  ngOnInit(): void {
    this.loadUsers();
  }

  onFilterInput(value: string): void {
    this.filterTerm = value;
  }

  onEstadoChange(value: string): void {
    this.estadoSeleccionado = value as FiltroEstado;
    this.loadUsers();
  }

  get filteredUsers(): ClienteItem[] {
    const normalizedQuery = this.normalizeText(this.filterTerm);

    if (!normalizedQuery) {
      return this.users;
    }

    const normalizedDniQuery = normalizedQuery.replace(/\./g, '');

    return this.users.filter((user) => {
      const fullName = `${user.nombre} ${user.apellido}`;
      const normalizedDni = this.normalizeText(user.dni).replace(/\./g, '');
      return (
        this.normalizeText(user.nombre).includes(normalizedQuery) ||
        this.normalizeText(user.apellido).includes(normalizedQuery) ||
        this.normalizeText(fullName).includes(normalizedQuery) ||
        (normalizedDniQuery.length > 0 && normalizedDni.includes(normalizedDniQuery))
      );
    });
  }

  accionPara(user: ClienteItem): AccionEstado {
    switch (user.estado) {
      case 'creado':
        return { etiqueta: 'Activar', destino: 'activo', peligrosa: false };
      case 'activo':
        return {
          etiqueta: 'Dar de baja',
          destino: 'baja',
          peligrosa: true,
          confirmar: `¿Dar de baja a ${user.nombre} ${user.apellido}? No va a poder iniciar sesion ni registrar sesiones, pero se conserva su historial.`,
        };
      case 'baja':
        return { etiqueta: 'Reactivar', destino: 'activo', peligrosa: false };
    }
  }

  ejecutarAccion(user: ClienteItem): void {
    const accion = this.accionPara(user);
    if (accion.confirmar && !window.confirm(accion.confirmar)) {
      return;
    }

    this.processingUserId = user.id;
    this.statusMessage = '';

    this.usuarioService
      .updateEstado(user.id, accion.destino)
      .pipe(
        finalize(() => {
          this.processingUserId = null;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (actualizado) => {
          this.statusMessage = `${user.nombre} ${user.apellido} ahora esta en estado ${this.etiquetasEstado[actualizado.estado]}.`;
          this.loadUsers(false);
        },
        error: (error: HttpErrorResponse) => {
          this.statusMessage = this.mensajeDeError(error, 'No se pudo actualizar el estado del cliente.');
        },
      });
  }

  private loadUsers(clearMessage = true): void {
    this.isLoading = true;
    if (clearMessage) {
      this.statusMessage = '';
    }
    this.cdr.markForCheck();

    const estado = this.estadoSeleccionado === 'todos' ? undefined : this.estadoSeleccionado;

    this.usuarioService
      .getClientes(estado)
      .pipe(
        finalize(() => {
          this.isLoading = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (users) => {
          this.users = users;
          this.cdr.detectChanges();
        },
        error: (error: HttpErrorResponse) => {
          this.statusMessage = this.mensajeDeError(error, 'No se pudieron cargar los clientes.');
          this.cdr.detectChanges();
        },
      });
  }

  private mensajeDeError(error: HttpErrorResponse, porDefecto: string): string {
    const message = (error?.error as { message?: string | string[] } | null)?.message;
    if (Array.isArray(message)) {
      return message.join(' ');
    }
    return message || porDefecto;
  }

  private normalizeText(value: string): string {
    return value
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .trim();
  }
}
