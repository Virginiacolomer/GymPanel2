import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { PageBgComponent } from '../../../../shared/page-bg/page-bg';
import { PageHeaderCompactComponent } from '../../../../shared/page-header-compact/page-header-compact';
import { CatalogoEjercicio } from '../../../ejercicios/models/ejercicio.model';
import { EjercicioService } from '../../../ejercicios/services/ejercicio.service';
import { ClienteItem } from '../../../usuarios/models/usuario.model';
import { UsuarioService } from '../../../usuarios/services/usuario.service';
import { FormularioPlanCu6Component } from '../../components/formulario-plan-cu6/formulario-plan-cu6';
import {
  CrearYAsignarPlanRequest,
  PlanCreadoYAsignadoResponse,
  PlanEntrenamientoResponse,
  extraerMensajeErrorBackend,
} from '../../models/plan.model';
import { PlanService } from '../../services/plan.service';

@Component({
  standalone: true,
  imports: [
    RouterLink,
    PageHeaderCompactComponent,
    PageBgComponent,
    FormularioPlanCu6Component,
  ],
  templateUrl: './crear-plan.html',
  styleUrl: './crear-plan.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CrearPlan implements OnInit {
  private readonly planService = inject(PlanService);
  private readonly usuarioService = inject(UsuarioService);
  private readonly ejercicioService = inject(EjercicioService);

  readonly cargandoDatos = signal<boolean>(true);
  readonly errorCargaInicial = signal<string>('');
  readonly clientesActivos = signal<ClienteItem[]>([]);
  readonly ejerciciosCatalogo = signal<CatalogoEjercicio[]>([]);

  readonly verificandoPlanVigente = signal<boolean>(false);
  readonly planVigenteActual = signal<PlanEntrenamientoResponse | null>(null);
  readonly clienteSeleccionadoId = signal<number | null>(null);

  readonly guardando = signal<boolean>(false);
  readonly errorEnvio = signal<string>('');
  readonly planCreado = signal<PlanCreadoYAsignadoResponse | null>(null);

  readonly nombresPorEjercicioId = computed<Map<number, string>>(() => {
    const mapa = new Map<number, string>();
    for (const ejercicio of this.ejerciciosCatalogo()) {
      mapa.set(ejercicio.id, ejercicio.nombre);
    }
    return mapa;
  });

  readonly nombreClienteSeleccionado = computed<string>(() => {
    const id = this.planCreado()?.cliente_id ?? this.clienteSeleccionadoId();
    if (!id) {
      return '';
    }
    const cliente = this.clientesActivos().find((c) => c.id === id);
    return cliente ? `${cliente.nombre} ${cliente.apellido}`.trim() : `Cliente #${id}`;
  });

  ngOnInit(): void {
    this.cargarDatosIniciales();
  }

  cargarDatosIniciales(): void {
    this.cargandoDatos.set(true);
    this.errorCargaInicial.set('');

    forkJoin({
      clientes: this.usuarioService.getClientes('activo'),
      ejercicios: this.ejercicioService.listarCatalogo(),
    })
      .pipe(finalize(() => this.cargandoDatos.set(false)))
      .subscribe({
        next: ({ clientes, ejercicios }) => {
          // CA-006.6 (R9): habilitar unicamente clientes en estado ACTIVO.
          this.clientesActivos.set(clientes.filter((c) => c.estado === 'activo'));
          this.ejerciciosCatalogo.set(ejercicios);
        },
        error: (err: unknown) => {
          this.errorCargaInicial.set(
            extraerMensajeErrorBackend(
              err,
              'No se pudieron cargar los clientes activos y el catálogo de ejercicios.',
            ),
          );
        },
      });
  }

  onClienteSeleccionado(clienteId: number | null): void {
    this.clienteSeleccionadoId.set(clienteId);
    this.planVigenteActual.set(null);
    this.errorEnvio.set('');

    if (!clienteId) {
      return;
    }

    // CA-006.2 (R10, E16): consultar si el cliente ya tiene Plan Vigente para advertir reemplazo.
    this.verificandoPlanVigente.set(true);
    this.planService
      .getPlanByUserId(clienteId)
      .pipe(finalize(() => this.verificandoPlanVigente.set(false)))
      .subscribe({
        next: (respuesta) => {
          if (this.clienteSeleccionadoId() === clienteId) {
            this.planVigenteActual.set(respuesta.plan ?? null);
          }
        },
        error: () => {
          if (this.clienteSeleccionadoId() === clienteId) {
            this.planVigenteActual.set(null);
          }
        },
      });
  }

  onPlanEnviado(payload: CrearYAsignarPlanRequest): void {
    if (this.guardando()) {
      return;
    }

    this.guardando.set(true);
    this.errorEnvio.set('');

    this.planService
      .crearYAsignarPlan(payload)
      .pipe(finalize(() => this.guardando.set(false)))
      .subscribe({
        next: (creado) => {
          this.planCreado.set(creado);
          this.planVigenteActual.set(null);
        },
        error: (err: unknown) => {
          // Paso 12: mostrar literalmente el error del backend sin perder el formulario.
          this.errorEnvio.set(
            extraerMensajeErrorBackend(err, 'No se pudo crear y asignar el plan.'),
          );
        },
      });
  }

  crearOtroPlan(): void {
    this.planCreado.set(null);
    this.planVigenteActual.set(null);
    this.clienteSeleccionadoId.set(null);
    this.errorEnvio.set('');
  }

  nombreEjercicio(ejercicioId: number): string {
    return this.nombresPorEjercicioId().get(ejercicioId) ?? `Ejercicio #${ejercicioId}`;
  }
}
