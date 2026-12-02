import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { PageBgComponent } from '../../../../shared/page-bg/page-bg';
import { PageHeaderCompactComponent } from '../../../../shared/page-header-compact/page-header-compact';
import { FormularioSesionComponent } from '../../components/formulario-sesion/formulario-sesion';
import {
  PlanVigenteParaSesion,
  RegistrarSesionRequest,
  SesionRegistradaResponse,
} from '../../models/sesion.model';
import { SesionService } from '../../services/sesion.service';

@Component({
  standalone: true,
  imports: [
    RouterLink,
    PageBgComponent,
    PageHeaderCompactComponent,
    FormularioSesionComponent,
  ],
  templateUrl: './registrar-sesion.html',
  styleUrl: './registrar-sesion.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RegistrarSesionPage implements OnInit {
  private readonly sesionService = inject(SesionService);

  readonly cargandoPlan = signal<boolean>(true);
  readonly sinPlanAsignado = signal<boolean>(false);
  readonly errorCarga = signal<string>('');
  readonly plan = signal<PlanVigenteParaSesion | null>(null);

  readonly guardando = signal<boolean>(false);
  readonly errorEnvio = signal<string>('');
  readonly sesionRegistrada = signal<SesionRegistradaResponse | null>(null);

  readonly nombresPorEjercicioId = computed(() => {
    const mapa = new Map<number, string>();
    const planActual = this.plan();
    if (!planActual) {
      return mapa;
    }
    for (const dia of planActual.dias) {
      for (const ej of dia.ejercicios) {
        mapa.set(ej.ejercicio_id, ej.nombre);
      }
    }
    return mapa;
  });

  ngOnInit(): void {
    this.cargarPlanVigente();
  }

  cargarPlanVigente(): void {
    this.cargandoPlan.set(true);
    this.sinPlanAsignado.set(false);
    this.errorCarga.set('');
    this.plan.set(null);

    this.sesionService
      .obtenerPlanVigente()
      .pipe(finalize(() => this.cargandoPlan.set(false)))
      .subscribe({
        next: (planVigente) => {
          this.plan.set(planVigente);
        },
        error: (err: unknown) => {
          const mensaje = this.extraerMensajeError(err);
          if (err instanceof HttpErrorResponse && err.status === 400) {
            this.sinPlanAsignado.set(true);
            this.errorCarga.set(mensaje || 'No tenés un plan asignado.');
            return;
          }
          this.errorCarga.set(
            mensaje || 'No se pudo cargar tu plan vigente en este momento.',
          );
        },
      });
  }

  onRegistrarSesion(payload: RegistrarSesionRequest): void {
    if (this.guardando()) {
      return;
    }

    this.guardando.set(true);
    this.errorEnvio.set('');

    this.sesionService
      .registrarSesion(payload)
      .pipe(finalize(() => this.guardando.set(false)))
      .subscribe({
        next: (respuesta) => {
          this.sesionRegistrada.set(respuesta);
        },
        error: (err: unknown) => {
          this.errorEnvio.set(
            this.extraerMensajeError(err) ||
              'No se pudo guardar la sesión. Intentá nuevamente.',
          );
        },
      });
  }

  registrarOtra(): void {
    this.sesionRegistrada.set(null);
    this.errorEnvio.set('');
  }

  nombreEjercicio(ejercicioId: number): string {
    return (
      this.nombresPorEjercicioId().get(ejercicioId) ?? `Ejercicio #${ejercicioId}`
    );
  }

  formatearFecha(iso: string): string {
    const fecha = new Date(iso);
    if (Number.isNaN(fecha.getTime())) {
      return iso;
    }
    return new Intl.DateTimeFormat('es-AR', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(fecha);
  }

  private extraerMensajeError(err: unknown): string {
    if (err instanceof HttpErrorResponse) {
      const msg = (err.error as { message?: string | string[] } | null)?.message;
      if (Array.isArray(msg)) {
        return msg.join(' ');
      }
      if (typeof msg === 'string' && msg.trim().length > 0) {
        return msg;
      }
    }
    return '';
  }
}
