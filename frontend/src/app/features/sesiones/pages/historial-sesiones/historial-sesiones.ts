import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { finalize } from 'rxjs/operators';
import { AuthStateService } from '../../../../core/services/auth-state.service';
import { PageBgComponent } from '../../../../shared/page-bg/page-bg';
import { PageHeaderCompactComponent } from '../../../../shared/page-header-compact/page-header-compact';
import { ClienteItem, UsuarioService } from '../../../usuarios/services/usuario.service';
import { ListaHistorialSesionesComponent } from '../../components/lista-historial-sesiones/lista-historial-sesiones';
import { SesionHistorialResponse } from '../../models/sesion.model';
import { SesionService } from '../../services/sesion.service';

@Component({
  selector: 'app-historial-sesiones',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    PageBgComponent,
    PageHeaderCompactComponent,
    ListaHistorialSesionesComponent,
  ],
  templateUrl: './historial-sesiones.html',
  styleUrl: './historial-sesiones.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HistorialSesionesPage implements OnInit {
  private readonly authState = inject(AuthStateService);
  private readonly sesionService = inject(SesionService);
  private readonly usuarioService = inject(UsuarioService);
  private readonly destroyRef = inject(DestroyRef);

  readonly esEntrenador = computed(() => this.authState.currentUser()?.role === 'ENTRENADOR');
  readonly backHref = computed(() => (this.esEntrenador() ? '/menu-entrenador' : '/menu-cliente'));

  readonly clientes = signal<ClienteItem[]>([]);
  readonly cargandoClientes = signal(false);
  readonly sesiones = signal<SesionHistorialResponse[]>([]);
  readonly cargandoHistorial = signal(false);
  readonly errorMensaje = signal('');

  readonly filtroForm = new FormGroup({
    clienteId: new FormControl<number | null>(null),
    desde: new FormControl<string>('', { nonNullable: true }),
    hasta: new FormControl<string>('', { nonNullable: true }),
  });

  ngOnInit(): void {
    const user = this.authState.getCurrentUser();
    if (!user) {
      this.errorMensaje.set('Debés iniciar sesión para consultar el historial.');
      return;
    }

    if (user.role === 'ENTRENADOR') {
      this.cargarClientesParaEntrenador();
      return;
    }

    const clienteId = Number(user.id);
    this.filtroForm.controls.clienteId.setValue(clienteId);
    this.consultarHistorial(clienteId);
  }

  aplicarFiltro(): void {
    const { clienteId, desde, hasta } = this.filtroForm.getRawValue();
    if (!clienteId) {
      this.errorMensaje.set('Seleccioná un cliente para consultar su historial.');
      return;
    }

    if (desde && hasta && desde > hasta) {
      this.errorMensaje.set('La fecha desde no puede ser posterior a la fecha hasta.');
      return;
    }

    this.consultarHistorial(clienteId, desde, hasta);
  }

  limpiarFiltro(): void {
    this.filtroForm.patchValue({ desde: '', hasta: '' });
    const clienteId = this.filtroForm.controls.clienteId.value;
    if (clienteId) {
      this.consultarHistorial(clienteId);
    }
  }

  onCambioCliente(): void {
    this.aplicarFiltro();
  }

  private cargarClientesParaEntrenador(): void {
    this.cargandoClientes.set(true);
    this.errorMensaje.set('');

    // CU3 / CA-009.8: lista todos los clientes (incluidos dados de baja)
    // para que el entrenador pueda consultar su historial conservado.
    this.usuarioService
      .getClientes()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargandoClientes.set(false)),
      )
      .subscribe({
        next: (lista) => {
          this.clientes.set(lista);
          if (lista.length > 0) {
            const primerId = lista[0].id;
            this.filtroForm.controls.clienteId.setValue(primerId);
            this.consultarHistorial(primerId);
          } else {
            this.sesiones.set([]);
          }
        },
        error: (err: HttpErrorResponse) => {
          this.errorMensaje.set(this.extraerMensajeError(err, 'No se pudo cargar la lista de clientes.'));
        },
      });
  }

  private consultarHistorial(clienteId: number, desde?: string, hasta?: string): void {
    this.cargandoHistorial.set(true);
    this.errorMensaje.set('');

    this.sesionService
      .obtenerHistorial(clienteId, { desde, hasta })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargandoHistorial.set(false)),
      )
      .subscribe({
        next: (lista) => {
          this.sesiones.set(lista);
        },
        error: (err: HttpErrorResponse) => {
          this.sesiones.set([]);
          this.errorMensaje.set(
            this.extraerMensajeError(err, 'No se pudo consultar el historial de sesiones.'),
          );
        },
      });
  }

  private extraerMensajeError(err: HttpErrorResponse, respaldo: string): string {
    const body = err.error as { message?: string | string[]; error?: string } | null;
    if (body && typeof body.message === 'string' && body.message.trim()) {
      return body.message;
    }
    if (body && Array.isArray(body.message) && body.message.length > 0) {
      return body.message.join('. ');
    }
    return respaldo;
  }
}
