import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs/operators';
import { AuthStateService } from '../../../../core/services/auth-state.service';
import { PageBgComponent } from '../../../../shared/page-bg/page-bg';
import { PageHeaderCompactComponent } from '../../../../shared/page-header-compact/page-header-compact';
import { GraficoEvolucionFisicaComponent } from '../../components/grafico-evolucion-fisica/grafico-evolucion-fisica';
import {
  EvaluacionFisicaResponse,
  MENSAJE_EVOLUCION_OPCIONAL,
  ResumenEvolucionResponse,
} from '../../models/evaluacion-fisica.model';
import { ProgresoService } from '../../services/progreso.service';

const RESUMEN_VACIO: ResumenEvolucionResponse = {
  total_registros: 0,
  peso_actual_kg: null,
  delta_peso_desde_inicio_kg: null,
  delta_peso_ultimo_cambio_kg: null,
  cintura_actual_cm: null,
  delta_cintura_desde_inicio_cm: null,
  masa_magra_actual_kg: null,
  delta_masa_magra_desde_inicio_kg: null,
};

// Pagina contenedora de CU11 (HU-011): autocarga opcional y privada de evolucion fisica.
@Component({
  selector: 'app-evolucion-fisica',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    PageBgComponent,
    PageHeaderCompactComponent,
    GraficoEvolucionFisicaComponent,
  ],
  templateUrl: './evolucion-fisica.html',
  styleUrl: './evolucion-fisica.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EvolucionFisicaPage implements OnInit {
  private readonly authState = inject(AuthStateService);
  private readonly progresoService = inject(ProgresoService);
  private readonly destroyRef = inject(DestroyRef);

  readonly mensajeOpcional = MENSAJE_EVOLUCION_OPCIONAL;
  readonly evaluaciones = signal<EvaluacionFisicaResponse[]>([]);
  readonly resumen = signal<ResumenEvolucionResponse>(RESUMEN_VACIO);
  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly errorMensaje = signal('');
  readonly exitoMensaje = signal('');

  private clienteId: number | null = null;

  readonly form = new FormGroup({
    pesoCorporalKg: new FormControl<number | null>(null, {
      validators: [Validators.required, Validators.min(0.1)],
    }),
    cinturaCm: new FormControl<number | null>(null, {
      validators: [Validators.min(0.1)],
    }),
    masaMagraKg: new FormControl<number | null>(null, {
      validators: [Validators.min(0.1)],
    }),
    notas: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.maxLength(500)],
    }),
  });

  ngOnInit(): void {
    const user = this.authState.getCurrentUser();
    if (!user) {
      this.errorMensaje.set('Debés iniciar sesión para ver tu evolución física.');
      return;
    }

    this.clienteId = Number(user.id);
    this.cargarEvolucion();
  }

  registrar(): void {
    if (this.clienteId === null) {
      return;
    }

    this.errorMensaje.set('');
    this.exitoMensaje.set('');

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorMensaje.set('Ingresá un peso corporal válido mayor a 0 kg.');
      return;
    }

    const raw = this.form.getRawValue();
    if (raw.pesoCorporalKg === null || raw.pesoCorporalKg <= 0) {
      this.errorMensaje.set('Ingresá un peso corporal válido mayor a 0 kg.');
      return;
    }

    this.guardando.set(true);
    this.progresoService
      .registrarEvaluacion(this.clienteId, {
        peso_corporal_kg: Number(raw.pesoCorporalKg),
        cintura_cm: raw.cinturaCm !== null ? Number(raw.cinturaCm) : null,
        masa_magra_kg: raw.masaMagraKg !== null ? Number(raw.masaMagraKg) : null,
        notas: raw.notas.trim() || null,
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.guardando.set(false)),
      )
      .subscribe({
        next: () => {
          this.form.reset({
            pesoCorporalKg: null,
            cinturaCm: null,
            masaMagraKg: null,
            notas: '',
          });
          this.exitoMensaje.set('Medición registrada en tu evolución física.');
          this.cargarEvolucion();
        },
        error: (err: HttpErrorResponse) => {
          this.errorMensaje.set(
            this.extraerMensajeError(err, 'No se pudo guardar tu medición física.'),
          );
        },
      });
  }

  private cargarEvolucion(): void {
    if (this.clienteId === null) {
      return;
    }

    this.cargando.set(true);
    this.errorMensaje.set('');

    this.progresoService
      .obtenerEvolucion(this.clienteId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargando.set(false)),
      )
      .subscribe({
        next: (res) => {
          this.evaluaciones.set(res.evaluaciones);
          this.resumen.set(res.resumen_evolucion);
        },
        error: (err: HttpErrorResponse) => {
          this.errorMensaje.set(
            this.extraerMensajeError(err, 'No se pudo cargar tu evolución física.'),
          );
        },
      });
  }

  private extraerMensajeError(err: HttpErrorResponse, respaldo: string): string {
    const body = err.error as { message?: string | string[] } | null;
    if (body && typeof body.message === 'string' && body.message.trim()) {
      return body.message;
    }
    if (body && Array.isArray(body.message) && body.message.length > 0) {
      return body.message.join('. ');
    }
    return respaldo;
  }
}
