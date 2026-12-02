import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { PageHeaderCompactComponent } from '../../shared/page-header-compact/page-header-compact';
import { PageBgComponent } from '../../shared/page-bg/page-bg';
import { AuthService } from '../../core/services/auth.service';
import {
  crearFormularioDatosPersonales,
  FormularioDatosPersonalesComponent,
} from '../../features/usuarios/components/formulario-datos-personales/formulario-datos-personales';

@Component({
  standalone: true,
  imports: [
    RouterLink,
    PageHeaderCompactComponent,
    PageBgComponent,
    FormularioDatosPersonalesComponent,
  ],
  templateUrl: './register.html',
  styleUrl: './register.css',
})
export class Register {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly form = crearFormularioDatosPersonales(true);

  loading = false;
  errorMessage = '';
  successMessage = '';

  onSubmit(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorMessage = 'Completa todos los campos obligatorios correctamente.';
      return;
    }

    const { email, nombre, apellido, dni, password, passwordConfirm, diasSemana } =
      this.form.getRawValue();

    if (password !== passwordConfirm) {
      this.errorMessage = 'Las contraseñas no coinciden.';
      return;
    }

    this.loading = true;

    this.authService
      .register({
        email: email.trim().toLowerCase(),
        nombre: nombre.trim(),
        apellido: apellido.trim(),
        dni: dni.trim(),
        password,
        ...(diasSemana ? { dias_semana: diasSemana } : {}),
      })
      .subscribe({
        next: () => {
          this.loading = false;
          this.successMessage =
            'Registro exitoso. Tu cuenta quedo pendiente de activacion por un entrenador.';
          this.form.reset();

          setTimeout(() => {
            this.router.navigate(['/login']);
          }, 900);
        },
        error: (error) => {
          this.loading = false;
          const msg = error?.error?.message ?? error?.message;
          if (Array.isArray(msg)) {
            this.errorMessage = msg.join(' ');
          } else if (typeof msg === 'string') {
            this.errorMessage = msg;
          } else if (error?.status === 409) {
            this.errorMessage = 'El correo electronico ya esta registrado.';
          } else {
            this.errorMessage = 'No se pudo registrar el usuario. Intenta nuevamente.';
          }
        },
      });
  }
}
