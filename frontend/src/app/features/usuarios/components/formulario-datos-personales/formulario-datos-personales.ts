import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

export interface FormularioDatosPersonalesControls {
  email: FormControl<string>;
  nombre: FormControl<string>;
  apellido: FormControl<string>;
  dni: FormControl<string>;
  password: FormControl<string>;
  passwordConfirm: FormControl<string>;
}

export type FormularioDatosPersonalesForm = FormGroup<FormularioDatosPersonalesControls>;

// Fabrica del Reactive Form tipado compartido entre /register (HU-004)
// y /alta-entrenador (HU-005). Las validaciones son solo de UX; el servidor
// revalida todas las reglas de negocio y formatos.
export function crearFormularioDatosPersonales(): FormularioDatosPersonalesForm {
  return new FormGroup<FormularioDatosPersonalesControls>({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    nombre: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    apellido: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    dni: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    passwordConfirm: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });
}

@Component({
  selector: 'app-formulario-datos-personales',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './formulario-datos-personales.html',
  styleUrl: './formulario-datos-personales.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormularioDatosPersonalesComponent {
  readonly form = input.required<FormularioDatosPersonalesForm>();
  readonly titulo = input.required<string>();
  readonly idPrefix = input<string>('persona');
  readonly submitLabel = input<string>('Guardar');
  readonly loadingLabel = input<string>('Guardando...');
  readonly loading = input<boolean>(false);
  readonly errorMessage = input<string>('');
  readonly successMessage = input<string>('');

  readonly enviar = output<void>();

  onSubmit(): void {
    this.enviar.emit();
  }
}
