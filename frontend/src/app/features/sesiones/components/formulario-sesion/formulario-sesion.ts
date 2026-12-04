import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  output,
  signal,
} from '@angular/core';
import {
  EjercicioFormularioItem,
  PlanVigenteParaSesion,
  RegistrarSesionRequest,
} from '../../models/sesion.model';

export interface ErroresEjercicio {
  series?: string;
  repeticiones?: string;
  cargaKg?: string;
}

@Component({
  selector: 'app-formulario-sesion',
  standalone: true,
  templateUrl: './formulario-sesion.html',
  styleUrl: './formulario-sesion.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormularioSesionComponent {
  readonly plan = input.required<PlanVigenteParaSesion>();
  readonly guardando = input(false);
  readonly sesionEnviada = output<RegistrarSesionRequest>();

  readonly diaSeleccionado = signal<number>(1);
  readonly ejercicios = signal<EjercicioFormularioItem[]>([]);
  readonly intentoEnvio = signal<boolean>(false);

  readonly diasDisponibles = computed(() => this.plan().dias);

  readonly erroresPorEjercicio = computed(() => {
    const mapa = new Map<number, ErroresEjercicio>();

    for (const item of this.ejercicios()) {
      if (!item.incluido) {
        continue;
      }

      const errores: ErroresEjercicio = {};

      if (
        item.series === null ||
        !Number.isInteger(item.series) ||
        item.series <= 0
      ) {
        errores.series = 'Ingresá un número entero mayor a 0.';
      }

      if (
        item.repeticiones === null ||
        !Number.isInteger(item.repeticiones) ||
        item.repeticiones <= 0
      ) {
        errores.repeticiones = 'Ingresá un número entero mayor a 0.';
      }

      if (
        item.cargaKg !== null &&
        (!Number.isFinite(item.cargaKg) || item.cargaKg < 0)
      ) {
        errores.cargaKg = 'La carga debe ser 0 kg o mayor.';
      } else if (item.cargaKg !== null && item.cargaKg > 9999.99) {
        errores.cargaKg = 'La carga supera el máximo permitido.';
      }

      if (errores.series || errores.repeticiones || errores.cargaKg) {
        mapa.set(item.ejercicioId, errores);
      }
    }

    return mapa;
  });

  readonly cantidadIncluidos = computed(
    () => this.ejercicios().filter((item) => item.incluido).length,
  );

  readonly puedeGuardar = computed(
    () =>
      !this.guardando() &&
      this.cantidadIncluidos() > 0 &&
      this.erroresPorEjercicio().size === 0,
  );

  constructor() {
    effect(() => {
      const planActual = this.plan();
      const primerDia = planActual.dias[0]?.numero_dia ?? 1;
      this.cargarDia(primerDia);
    });
  }

  seleccionarDia(numeroDia: number): void {
    this.cargarDia(numeroDia);
  }

  toggleIncluido(ejercicioId: number): void {
    this.ejercicios.update((lista) =>
      lista.map((item) =>
        item.ejercicioId === ejercicioId
          ? { ...item, incluido: !item.incluido }
          : item,
      ),
    );
  }

  actualizarCampo(
    ejercicioId: number,
    campo: 'series' | 'repeticiones' | 'cargaKg',
    valorCrudo: string,
  ): void {
    const limpio = valorCrudo.trim();
    const valorNumerico = limpio === '' ? null : Number(limpio);

    this.ejercicios.update((lista) =>
      lista.map((item) =>
        item.ejercicioId === ejercicioId
          ? { ...item, [campo]: valorNumerico }
          : item,
      ),
    );
  }

  formatearPrescripcion(item: EjercicioFormularioItem): string {
    const partes: string[] = [];
    if (item.prescripcionSeries !== null && item.prescripcionRepeticiones !== null) {
      partes.push(`${item.prescripcionSeries} × ${item.prescripcionRepeticiones}`);
    }
    if (item.prescripcionCargaKg !== null) {
      partes.push(`${item.prescripcionCargaKg} kg`);
    }
    return partes.length > 0
      ? `Planificado: ${partes.join(' · ')}`
      : 'Sin prescripción numérica';
  }

  enviar(): void {
    this.intentoEnvio.set(true);

    if (!this.puedeGuardar()) {
      return;
    }

    const incluidos = this.ejercicios().filter((item) => item.incluido);
    this.sesionEnviada.emit({
      dia_plan: this.diaSeleccionado(),
      ejercicios: incluidos.map((item) => ({
        ejercicio_id: item.ejercicioId,
        series: item.series as number,
        repeticiones: item.repeticiones as number,
        carga_kg: item.cargaKg,
      })),
    });
  }

  private cargarDia(numeroDia: number): void {
    const dia = this.plan().dias.find((d) => d.numero_dia === numeroDia);
    this.diaSeleccionado.set(numeroDia);
    this.intentoEnvio.set(false);

    if (!dia) {
      this.ejercicios.set([]);
      return;
    }

    this.ejercicios.set(
      dia.ejercicios.map((ej) => ({
        ejercicioId: ej.ejercicio_id,
        nombre: ej.nombre,
        incluido: true,
        prescripcionSeries: ej.series,
        prescripcionRepeticiones: ej.repeticiones,
        prescripcionCargaKg: ej.carga_kg,
        series: ej.series,
        repeticiones: ej.repeticiones,
        cargaKg: ej.carga_kg,
      })),
    );
  }
}
