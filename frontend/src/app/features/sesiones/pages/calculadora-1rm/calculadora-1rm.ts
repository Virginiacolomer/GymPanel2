import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { PageBgComponent } from '../../../../shared/page-bg/page-bg';
import { PageHeaderCompactComponent } from '../../../../shared/page-header-compact/page-header-compact';
import {
  EJERCICIOS_BASICOS_1RM,
  MENSAJE_AVISO_ORIENTATIVO_1RM,
  calcular1RM,
} from '../../models/calculadora-1rm.model';
import { TablaCargasRmComponent } from '../../components/tabla-cargas-rm/tabla-cargas-rm';

@Component({
  selector: 'app-calculadora-1rm',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    PageBgComponent,
    PageHeaderCompactComponent,
    TablaCargasRmComponent,
  ],
  templateUrl: './calculadora-1rm.html',
  styleUrl: './calculadora-1rm.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Calculadora1RmPage {
  readonly ejercicios = EJERCICIOS_BASICOS_1RM;
  readonly avisoOrientativo = MENSAJE_AVISO_ORIENTATIVO_1RM;

  readonly form = new FormGroup({
    ejercicio: new FormControl<string>(EJERCICIOS_BASICOS_1RM[0].id, {
      nonNullable: true,
      validators: [Validators.required],
    }),
    cargaKg: new FormControl<number | null>(80, {
      validators: [Validators.required, Validators.min(0.1)],
    }),
    repeticiones: new FormControl<number | null>(6, {
      validators: [Validators.required, Validators.min(1)],
    }),
  });

  private readonly valoresFormulario = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });

  readonly resultado = computed(() => {
    const { cargaKg, repeticiones } = this.valoresFormulario();
    return calcular1RM(cargaKg, repeticiones);
  });

  readonly repeticionesIngresadas = computed(() => this.valoresFormulario().repeticiones ?? null);

  readonly nombreEjercicioSeleccionado = computed(() => {
    const id = this.valoresFormulario().ejercicio;
    return this.ejercicios.find((e) => e.id === id)?.nombre ?? this.ejercicios[0].nombre;
  });
}
