import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import {
  AbstractControl,
  FormArray,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ZoomableImageComponent } from '../../../../shared/zoomable-image/zoomable-image';
import { CatalogoEjercicio } from '../../../ejercicios/models/ejercicio.model';
import { ClienteItem } from '../../../usuarios/models/usuario.model';
import {
  CrearYAsignarPlanRequest,
  PlanEntrenamientoResponse,
} from '../../models/plan.model';

export type EjercicioPlanFormGroup = FormGroup<{
  ejercicio_id: FormControl<number | null>;
  series: FormControl<number | null>;
  repeticiones: FormControl<number | null>;
  carga_kg: FormControl<number | null>;
}>;

export type DiaPlanFormGroup = FormGroup<{
  ejercicios: FormArray<EjercicioPlanFormGroup>;
}>;

export interface OpcionEjercicioPicker {
  ejercicio: CatalogoEjercicio;
  yaIncluido: boolean;
}

function noSoloEspaciosValidator(control: AbstractControl): ValidationErrors | null {
  const value = control.value;
  if (typeof value !== 'string' || value.trim().length === 0) {
    return { soloEspacios: true };
  }
  return null;
}

function enteroPositivoValidator(control: AbstractControl): ValidationErrors | null {
  const value = control.value;
  if (value === null || value === '' || value === undefined) {
    return { required: true };
  }
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    return { enteroPositivo: true };
  }
  return null;
}

function cargaOpcionalValidaValidator(control: AbstractControl): ValidationErrors | null {
  const value = control.value;
  if (value === null || value === '' || value === undefined) {
    return null;
  }
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) {
    return { cargaNegativa: true };
  }
  return null;
}

function normalizarTexto(texto: string): string {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

const MAX_DIAS_SEMANA = 7;

@Component({
  selector: 'app-formulario-plan-cu6',
  standalone: true,
  imports: [ReactiveFormsModule, ZoomableImageComponent],
  templateUrl: './formulario-plan-cu6.html',
  styleUrl: './formulario-plan-cu6.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'cerrarDropdowns()',
  },
})
export class FormularioPlanCu6Component {
  private readonly hostRef = inject(ElementRef<HTMLElement>);

  readonly clientes = input<ClienteItem[]>([]);
  readonly ejerciciosCatalogo = input<CatalogoEjercicio[]>([]);
  readonly cargandoDatos = input<boolean>(false);
  readonly guardando = input<boolean>(false);
  readonly verificandoPlanVigente = input<boolean>(false);
  readonly planVigenteActual = input<PlanEntrenamientoResponse | null>(null);
  readonly errorBackend = input<string>('');

  readonly clienteSeleccionado = output<number | null>();
  readonly planEnviado = output<CrearYAsignarPlanRequest>();

  readonly clienteIdActual = signal<number | null>(null);
  readonly diaActivoIndex = signal<number>(0);
  readonly ejerciciosVersion = signal<number>(0);
  readonly esperandoConfirmacionReemplazo = signal<boolean>(false);
  readonly avisoRecorteDias = signal<string>('');
  readonly intentoEnvio = signal<boolean>(false);

  // Estado UI de los selectores custom dark (sin <select> nativo)
  readonly clienteDropdownAbierto = signal<boolean>(false);
  readonly busquedaCliente = signal<string>('');
  readonly ejercicioDropdownAbierto = signal<boolean>(false);
  readonly busquedaEjercicio = signal<string>('');

  readonly form = new FormGroup({
    cliente_id: new FormControl<number | null>(null, {
      validators: [Validators.required],
    }),
    nombre: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(120), noSoloEspaciosValidator],
    }),
    descripcion: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.maxLength(500)],
    }),
    dias: new FormArray<DiaPlanFormGroup>([this.crearDiaGroup()]),
  });

  readonly clienteActual = computed<ClienteItem | null>(() => {
    const id = this.clienteIdActual();
    if (!id) {
      return null;
    }
    return this.clientes().find((cliente) => cliente.id === id) ?? null;
  });

  readonly clientesFiltrados = computed<ClienteItem[]>(() => {
    const filtro = normalizarTexto(this.busquedaCliente());
    if (!filtro) {
      return this.clientes();
    }
    return this.clientes().filter((cliente) => {
      const nombreCompleto = normalizarTexto(`${cliente.nombre} ${cliente.apellido}`);
      const dni = normalizarTexto(cliente.dni ?? '');
      return nombreCompleto.includes(filtro) || dni.includes(filtro);
    });
  });

  readonly limiteDiasCliente = computed<number | null>(() => {
    const diasSemana = this.clienteActual()?.dias_semana;
    return typeof diasSemana === 'number' && diasSemana > 0 ? diasSemana : null;
  });

  readonly clienteSinDiasCargados = computed<boolean>(() => {
    return this.clienteActual() !== null && this.limiteDiasCliente() === null;
  });

  readonly maxDiasPermitidos = computed<number>(() => {
    return this.limiteDiasCliente() ?? MAX_DIAS_SEMANA;
  });

  readonly ejerciciosPorId = computed<Map<number, CatalogoEjercicio>>(() => {
    const mapa = new Map<number, CatalogoEjercicio>();
    for (const ejercicio of this.ejerciciosCatalogo()) {
      mapa.set(ejercicio.id, ejercicio);
    }
    return mapa;
  });

  readonly idsEjerciciosUsadosEnPlan = computed<Set<number>>(() => {
    this.ejerciciosVersion();
    const usados = new Set<number>();
    for (let d = 0; d < this.diasArray.length; d += 1) {
      const filas = this.ejerciciosDeDia(d);
      for (let e = 0; e < filas.length; e += 1) {
        const id = filas.at(e).controls.ejercicio_id.value;
        if (typeof id === 'number' && id > 0) {
          usados.add(id);
        }
      }
    }
    return usados;
  });

  readonly opcionesEjercicioPicker = computed<OpcionEjercicioPicker[]>(() => {
    const filtro = normalizarTexto(this.busquedaEjercicio());
    const usados = this.idsEjerciciosUsadosEnPlan();

    const filtrados = this.ejerciciosCatalogo().filter((ejercicio) => {
      if (!filtro) {
        return true;
      }
      return normalizarTexto(ejercicio.nombre).includes(filtro);
    });

    const disponibles: OpcionEjercicioPicker[] = [];
    const incluidos: OpcionEjercicioPicker[] = [];

    for (const ejercicio of filtrados) {
      const item: OpcionEjercicioPicker = {
        ejercicio,
        yaIncluido: usados.has(ejercicio.id),
      };
      if (item.yaIncluido) {
        incluidos.push(item);
      } else {
        disponibles.push(item);
      }
    }

    return [...disponibles, ...incluidos];
  });

  constructor() {
    effect(() => {
      if (this.guardando()) {
        this.form.disable({ emitEvent: false });
      } else {
        this.form.enable({ emitEvent: false });
      }
    });
  }

  get diasArray(): FormArray<DiaPlanFormGroup> {
    return this.form.controls.dias;
  }

  ejerciciosDeDia(diaIndex: number): FormArray<EjercicioPlanFormGroup> {
    return this.diasArray.at(diaIndex).controls.ejercicios;
  }

  cantidadEjerciciosAsignados(diaIndex: number): number {
    this.ejerciciosVersion();
    return this.ejerciciosDeDia(diaIndex).controls.filter(
      (ctrl) => ctrl.controls.ejercicio_id.value !== null,
    ).length;
  }

  onDocumentClick(event: Event): void {
    const target = event.target as HTMLElement | null;
    if (!target) {
      return;
    }

    const host = this.hostRef.nativeElement;
    const clienteDropdown = host.querySelector('.cliente-dropdown');
    if (this.clienteDropdownAbierto() && clienteDropdown && !clienteDropdown.contains(target)) {
      this.clienteDropdownAbierto.set(false);
    }

    const ejercicioPicker = host.querySelector('.ejercicio-picker');
    if (this.ejercicioDropdownAbierto() && ejercicioPicker && !ejercicioPicker.contains(target)) {
      this.ejercicioDropdownAbierto.set(false);
    }
  }

  cerrarDropdowns(): void {
    this.clienteDropdownAbierto.set(false);
    this.ejercicioDropdownAbierto.set(false);
  }

  toggleClienteDropdown(): void {
    if (this.cargandoDatos() || this.guardando()) {
      return;
    }
    const proximo = !this.clienteDropdownAbierto();
    this.clienteDropdownAbierto.set(proximo);
    if (proximo) {
      this.ejercicioDropdownAbierto.set(false);
    }
  }

  onBusquedaClienteInput(valor: string): void {
    this.busquedaCliente.set(valor);
  }

  seleccionarCliente(clienteId: number | null): void {
    this.onClienteChange(clienteId ? String(clienteId) : '');
    this.clienteDropdownAbierto.set(false);
    this.busquedaCliente.set('');
  }

  onClienteChange(rawValue: string): void {
    const parsed = rawValue ? Number(rawValue) : null;
    const clienteId = parsed && Number.isInteger(parsed) && parsed > 0 ? parsed : null;

    this.form.controls.cliente_id.setValue(clienteId);
    this.form.controls.cliente_id.markAsTouched();
    this.clienteIdActual.set(clienteId);
    this.esperandoConfirmacionReemplazo.set(false);
    this.avisoRecorteDias.set('');

    const cliente = this.clientes().find((item) => item.id === clienteId) ?? null;
    const tope =
      typeof cliente?.dias_semana === 'number' && cliente.dias_semana > 0
        ? cliente.dias_semana
        : null;

    if (tope !== null && this.diasArray.length > tope) {
      while (this.diasArray.length > tope) {
        this.diasArray.removeAt(this.diasArray.length - 1);
      }
      this.avisoRecorteDias.set(
        `Se ajustó el plan al máximo de ${tope} días por semana del cliente seleccionado.`,
      );
      this.diaActivoIndex.update((idx) => Math.min(idx, this.diasArray.length - 1));
      this.ejerciciosVersion.update((v) => v + 1);
    }

    this.clienteSeleccionado.emit(clienteId);
  }

  seleccionarDia(diaIndex: number): void {
    if (diaIndex < 0 || diaIndex >= this.diasArray.length) {
      return;
    }
    this.diaActivoIndex.set(diaIndex);
    this.ejercicioDropdownAbierto.set(false);
    this.busquedaEjercicio.set('');
  }

  diaTieneErrores(diaIndex: number): boolean {
    const dia = this.diasArray.at(diaIndex);
    return Boolean(dia && dia.invalid && (this.intentoEnvio() || dia.touched));
  }

  agregarDia(): void {
    if (this.diasArray.length >= this.maxDiasPermitidos() || this.guardando()) {
      return;
    }
    this.diasArray.push(this.crearDiaGroup());
    this.diaActivoIndex.set(this.diasArray.length - 1);
    this.esperandoConfirmacionReemplazo.set(false);
    this.ejercicioDropdownAbierto.set(false);
    this.busquedaEjercicio.set('');
    this.ejerciciosVersion.update((v) => v + 1);
  }

  quitarDia(diaIndex: number): void {
    if (this.diasArray.length <= 1 || this.guardando()) {
      return;
    }
    this.diasArray.removeAt(diaIndex);
    this.diaActivoIndex.update((idx) => Math.min(idx, this.diasArray.length - 1));
    this.esperandoConfirmacionReemplazo.set(false);
    this.ejercicioDropdownAbierto.set(false);
    this.ejerciciosVersion.update((v) => v + 1);
  }

  abrirEjercicioDropdown(): void {
    if (this.guardando() || this.cargandoDatos()) {
      return;
    }
    this.clienteDropdownAbierto.set(false);
    this.ejercicioDropdownAbierto.set(true);
  }

  onBusquedaEjercicioInput(valor: string): void {
    this.busquedaEjercicio.set(valor);
    if (!this.ejercicioDropdownAbierto()) {
      this.ejercicioDropdownAbierto.set(true);
    }
  }

  agregarEjercicioDesdePicker(diaIndex: number, ejercicio: CatalogoEjercicio): void {
    if (this.guardando() || this.idsEjerciciosUsadosEnPlan().has(ejercicio.id)) {
      return;
    }

    const filas = this.ejerciciosDeDia(diaIndex);
    const primeraFila = filas.at(0);

    // Si el día solo tenía el renglón inicial sin asignar, lo completamos directamente.
    if (filas.length === 1 && primeraFila && primeraFila.controls.ejercicio_id.value === null) {
      primeraFila.controls.ejercicio_id.setValue(ejercicio.id);
      primeraFila.controls.ejercicio_id.markAsDirty();
    } else {
      filas.push(this.crearEjercicioGroup(ejercicio.id));
    }

    this.esperandoConfirmacionReemplazo.set(false);
    this.busquedaEjercicio.set('');
    this.ejercicioDropdownAbierto.set(false);
    this.ejerciciosVersion.update((v) => v + 1);
  }

  agregarEjercicio(diaIndex: number): void {
    if (this.guardando()) {
      return;
    }
    this.ejerciciosDeDia(diaIndex).push(this.crearEjercicioGroup());
    this.esperandoConfirmacionReemplazo.set(false);
    this.ejerciciosVersion.update((v) => v + 1);
  }

  quitarEjercicio(diaIndex: number, ejIndex: number): void {
    if (this.guardando()) {
      return;
    }
    const ejercicios = this.ejerciciosDeDia(diaIndex);
    if (ejercicios.length <= 1) {
      const unica = ejercicios.at(0);
      if (unica) {
        unica.controls.ejercicio_id.setValue(null);
        unica.controls.series.setValue(3);
        unica.controls.repeticiones.setValue(10);
        unica.controls.carga_kg.setValue(null);
        unica.markAsUntouched();
      }
    } else {
      ejercicios.removeAt(ejIndex);
    }
    this.esperandoConfirmacionReemplazo.set(false);
    this.ejerciciosVersion.update((v) => v + 1);
  }

  onEjercicioChange(): void {
    this.esperandoConfirmacionReemplazo.set(false);
    this.ejerciciosVersion.update((v) => v + 1);
  }

  // CA-006.4 (R6, E5): filtra ejercicios ya elegidos en cualquier otro renglon del plan.
  ejerciciosDisponiblesPara(diaIndex: number, ejIndex: number): CatalogoEjercicio[] {
    this.ejerciciosVersion();
    const seleccionadoActual = this.ejerciciosDeDia(diaIndex).at(ejIndex)?.controls.ejercicio_id.value;
    const usadosEnOtrasFilas = new Set<number>();

    for (let d = 0; d < this.diasArray.length; d += 1) {
      const filas = this.ejerciciosDeDia(d);
      for (let e = 0; e < filas.length; e += 1) {
        if (d === diaIndex && e === ejIndex) {
          continue;
        }
        const id = filas.at(e).controls.ejercicio_id.value;
        if (typeof id === 'number' && id > 0) {
          usadosEnOtrasFilas.add(id);
        }
      }
    }

    return this.ejerciciosCatalogo().filter(
      (ejercicio) => ejercicio.id === seleccionadoActual || !usadosEnOtrasFilas.has(ejercicio.id),
    );
  }

  imagenEjercicioSeleccionado(diaIndex: number, ejIndex: number): string | null {
    const id = this.ejerciciosDeDia(diaIndex).at(ejIndex)?.controls.ejercicio_id.value;
    if (!id) {
      return null;
    }
    return this.ejerciciosPorId().get(id)?.imagenUrl ?? null;
  }

  nombreEjercicioSeleccionado(diaIndex: number, ejIndex: number): string {
    const id = this.ejerciciosDeDia(diaIndex).at(ejIndex)?.controls.ejercicio_id.value;
    if (!id) {
      return 'Ejercicio';
    }
    const nombre = this.ejerciciosPorId().get(id)?.nombre ?? 'Ejercicio';
    return this.formatearNombreEjercicio(nombre);
  }

  formatearNombreEjercicio(nombre: string): string {
    const limpio = nombre.trim();
    if (!limpio) {
      return 'Ejercicio';
    }
    if (limpio === limpio.toUpperCase()) {
      return limpio.charAt(0).toUpperCase() + limpio.slice(1).toLowerCase();
    }
    return limpio;
  }

  badgeDiasCliente(cliente: ClienteItem): string {
    return typeof cliente.dias_semana === 'number' && cliente.dias_semana > 0
      ? `${cliente.dias_semana} días`
      : 'Sin días cargados';
  }

  etiquetaCliente(cliente: ClienteItem): string {
    const nombreCompleto = `${cliente.nombre} ${cliente.apellido}`.trim();
    const dias =
      typeof cliente.dias_semana === 'number' && cliente.dias_semana > 0
        ? `${cliente.dias_semana} días/semana`
        : 'sin días cargados';
    return `${nombreCompleto} (${dias})`;
  }

  solicitarEnvio(): void {
    this.intentoEnvio.set(true);
    this.form.markAllAsTouched();
    this.cerrarDropdowns();

    if (this.form.invalid || this.guardando() || this.verificandoPlanVigente()) {
      const primerDiaInvalido = this.diasArray.controls.findIndex((dia) => dia.invalid);
      if (primerDiaInvalido !== -1 && !this.diasArray.at(this.diaActivoIndex())?.invalid) {
        this.diaActivoIndex.set(primerDiaInvalido);
      }
      return;
    }

    // CA-006.2 (R10, E16): si el cliente ya posee Plan Vigente, pedir confirmacion explicita.
    if (this.planVigenteActual() && !this.esperandoConfirmacionReemplazo()) {
      this.esperandoConfirmacionReemplazo.set(true);
      return;
    }

    this.emitirPayload();
  }

  confirmarReemplazo(): void {
    if (this.form.invalid || this.guardando()) {
      return;
    }
    this.esperandoConfirmacionReemplazo.set(false);
    this.emitirPayload();
  }

  cancelarReemplazo(): void {
    this.esperandoConfirmacionReemplazo.set(false);
  }

  private emitirPayload(): void {
    const raw = this.form.getRawValue();
    const descripcionLimpia = raw.descripcion.trim();

    const payload: CrearYAsignarPlanRequest = {
      cliente_id: Number(raw.cliente_id),
      nombre: raw.nombre.trim(),
      ...(descripcionLimpia ? { descripcion: descripcionLimpia } : {}),
      dias: raw.dias.map((dia, index) => ({
        numero_dia: index + 1,
        ejercicios: dia.ejercicios.map((ej) => {
          const cargaVal =
            ej.carga_kg === null || ej.carga_kg === undefined || String(ej.carga_kg) === ''
              ? null
              : Number(ej.carga_kg);
          return {
            ejercicio_id: Number(ej.ejercicio_id),
            series: Number(ej.series),
            repeticiones: Number(ej.repeticiones),
            carga_kg: cargaVal,
          };
        }),
      })),
    };

    this.planEnviado.emit(payload);
  }

  private crearDiaGroup(): DiaPlanFormGroup {
    return new FormGroup({
      ejercicios: new FormArray<EjercicioPlanFormGroup>([this.crearEjercicioGroup()]),
    });
  }

  private crearEjercicioGroup(ejercicioId: number | null = null): EjercicioPlanFormGroup {
    return new FormGroup({
      ejercicio_id: new FormControl<number | null>(ejercicioId, {
        validators: [Validators.required, Validators.min(1)],
      }),
      series: new FormControl<number | null>(3, {
        validators: [Validators.required, enteroPositivoValidator],
      }),
      repeticiones: new FormControl<number | null>(10, {
        validators: [Validators.required, enteroPositivoValidator],
      }),
      carga_kg: new FormControl<number | null>(null, {
        validators: [cargaOpcionalValidaValidator],
      }),
    });
  }
}
