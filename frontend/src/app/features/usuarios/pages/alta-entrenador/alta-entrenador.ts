import { Component, inject } from '@angular/core';
import { PageHeaderCompactComponent } from '../../../../shared/page-header-compact/page-header-compact';
import { PageBgComponent } from '../../../../shared/page-bg/page-bg';
import {
  crearFormularioDatosPersonales,
  FormularioDatosPersonalesComponent,
} from '../../components/formulario-datos-personales/formulario-datos-personales';
import { UsuarioService } from '../../services/usuario.service';

// CU5 / HU-005: pantalla contenedora para que un entrenador autenticado
// registre a otro entrenador (cuenta directamente activa).
@Component({
  standalone: true,
  imports: [PageHeaderCompactComponent, PageBgComponent, FormularioDatosPersonalesComponent],
  templateUrl: './alta-entrenador.html',
  styleUrl: './alta-entrenador.css',
})
export class AltaEntrenador {
  private readonly usuarioService = inject(UsuarioService);

  readonly form = crearFormularioDatosPersonales();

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

    const { email, nombre, apellido, dni, password, passwordConfirm } = this.form.getRawValue();

    if (password !== passwordConfirm) {
      this.errorMessage = 'Las contraseñas no coinciden.';
      return;
    }

    this.loading = true;

    this.usuarioService
      .registrarEntrenador({
        email: email.trim().toLowerCase(),
        nombre: nombre.trim(),
        apellido: apellido.trim(),
        dni: dni.trim(),
        password,
      })
      .subscribe({
        next: () => {
          this.loading = false;
          this.successMessage = 'Entrenador registrado. Ya puede iniciar sesión.';
          this.form.reset();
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
            this.errorMessage = 'No se pudo registrar el entrenador. Intenta nuevamente.';
          }
        },
      });
  }
}
