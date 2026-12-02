import { Component, inject, signal } from '@angular/core';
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

  readonly loading = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');

  onSubmit(): void {
    this.errorMessage.set('');
    this.successMessage.set('');

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorMessage.set('Completa todos los campos obligatorios correctamente.');
      return;
    }

    const { email, nombre, apellido, dni, password, passwordConfirm } = this.form.getRawValue();

    if (password !== passwordConfirm) {
      this.errorMessage.set('Las contraseñas no coinciden.');
      return;
    }

    this.loading.set(true);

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
          this.loading.set(false);
          this.successMessage.set('Entrenador registrado. Ya puede iniciar sesión.');
          this.form.reset();
        },
        error: (error) => {
          this.loading.set(false);
          const msg = error?.error?.message ?? error?.message;
          if (Array.isArray(msg)) {
            this.errorMessage.set(msg.join(' '));
          } else if (typeof msg === 'string') {
            this.errorMessage.set(msg);
          } else if (error?.status === 409) {
            this.errorMessage.set('El correo electronico ya esta registrado.');
          } else {
            this.errorMessage.set('No se pudo registrar el entrenador. Intenta nuevamente.');
          }
        },
      });
  }
}
